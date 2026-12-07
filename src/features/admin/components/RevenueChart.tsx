import { useEffect, useMemo, useRef, useState } from "react";
import type { CurrencyCode } from "@/types";
import { useAdminT } from "../i18n";
import { formatAmount, formatCompact, formatShortDate } from "../lib";

export interface ChartPoint {
  /** Bucket start (ISO). */
  date: string;
  /** Bucket end label for weekly buckets. */
  endDate?: string;
  revenue: number;
  orders: number;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Rounds an axis maximum up to a clean step. */
function niceMax(value: number) {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
}

const HEIGHT = 280;
const PAD = { top: 16, right: 12, bottom: 30, left: 56 };

/** Revenue as a soft area line over order-count bars. Rendered LTR (time runs left to right). */
export function RevenueChart({ data, currency }: { data: ChartPoint[]; currency: CurrencyCode }) {
  const { t, lang } = useAdminT();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const geo = useMemo(() => {
    const innerW = Math.max(0, width - PAD.left - PAD.right);
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    const maxRev = niceMax(Math.max(...data.map((d) => d.revenue), 0) * 1.08);
    const maxOrd = Math.max(...data.map((d) => d.orders), 1);
    const step = data.length ? innerW / data.length : 0;
    const x = (i: number) => PAD.left + step * i + step / 2;
    const y = (v: number) => PAD.top + innerH - (v / maxRev) * innerH;
    const pts = data.map((d, i) => [x(i), y(d.revenue)] as const);
    // Monotone-ish smoothing with horizontal control points.
    const line = pts
      .map(([px, py], i) => {
        if (i === 0) return `M${px},${py}`;
        const [qx, qy] = pts[i - 1];
        const mx = (qx + px) / 2;
        return `C${mx},${qy} ${mx},${py} ${px},${py}`;
      })
      .join(" ");
    const area = pts.length
      ? `${line} L${pts[pts.length - 1][0]},${PAD.top + innerH} L${pts[0][0]},${PAD.top + innerH} Z`
      : "";
    const barW = Math.min(18, step * 0.5);
    const barH = (o: number) => (o / maxOrd) * innerH * 0.42;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: maxRev * f, y: y(maxRev * f) }));
    const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 64)));
    return { innerW, innerH, step, x, y, line, area, barW, barH, ticks, labelEvery, pts };
  }, [data, width]);

  const active = hover !== null ? data[hover] : null;
  const bottom = PAD.top + geo.innerH;

  return (
    <div ref={ref} dir="ltr" className="relative w-full select-none" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          className="overflow-visible"
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={t.overview.revenueOrders}
        >
          <defs>
            <linearGradient id="rev-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2c1a19" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#2c1a19" stopOpacity="0" />
            </linearGradient>
          </defs>

          {geo.ticks.map((tk) => (
            <g key={tk.v}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={tk.y}
                y2={tk.y}
                stroke="#f3e9df"
                strokeDasharray={tk.v === 0 ? undefined : "3 4"}
              />
              <text
                x={PAD.left - 10}
                y={tk.y}
                dy="0.32em"
                textAnchor="end"
                className="fill-taupe-500 text-[11px]"
              >
                {formatCompact(tk.v, currency, lang)}
              </text>
            </g>
          ))}

          {data.map((d, i) => (
            <rect
              key={`b-${d.date}`}
              x={geo.x(i) - geo.barW / 2}
              y={bottom - geo.barH(d.orders)}
              width={geo.barW}
              height={geo.barH(d.orders)}
              rx={Math.min(4, geo.barW / 2)}
              className="transition-[fill] duration-150"
              fill={hover === i ? "#c9b8a8" : "#e9e3dc"}
            />
          ))}

          <path d={geo.area} fill="url(#rev-fill)" />
          <path
            d={geo.line}
            fill="none"
            stroke="#2c1a19"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {data.map((d, i) =>
            i % geo.labelEvery === 0 ? (
              <text
                key={`l-${d.date}`}
                x={geo.x(i)}
                y={HEIGHT - 8}
                textAnchor="middle"
                className="fill-taupe-500 text-[11px]"
              >
                {formatShortDate(d.date, lang)}
              </text>
            ) : null,
          )}

          {hover !== null && geo.pts[hover] && (
            <g pointerEvents="none">
              <line
                x1={geo.pts[hover][0]}
                x2={geo.pts[hover][0]}
                y1={PAD.top}
                y2={bottom}
                stroke="#c9b8a8"
                strokeDasharray="3 3"
              />
              <circle
                cx={geo.pts[hover][0]}
                cy={geo.pts[hover][1]}
                r={5}
                fill="#fff"
                stroke="#2c1a19"
                strokeWidth={2}
              />
            </g>
          )}

          {data.map((d, i) => (
            <rect
              key={`h-${d.date}`}
              x={PAD.left + geo.step * i}
              y={PAD.top}
              width={geo.step}
              height={geo.innerH}
              fill="transparent"
              onPointerEnter={() => setHover(i)}
            />
          ))}
        </svg>
      )}

      {active && hover !== null && geo.pts[hover] && (
        <div
          className="pointer-events-none absolute z-10 min-w-[150px] rounded-xl border border-cream-200 bg-white px-3 py-2.5 shadow-[0_16px_32px_-16px_rgb(44_26_25/0.35)]"
          style={{
            left: Math.min(Math.max(geo.pts[hover][0] - 75, 0), width - 160),
            top: Math.max(geo.pts[hover][1] - 92, 0),
          }}
          dir={lang === "ar" ? "rtl" : "ltr"}
        >
          <p className="text-[11.5px] text-taupe-500">
            {formatShortDate(active.date, lang)}
            {active.endDate && ` – ${formatShortDate(active.endDate, lang)}`}
          </p>
          <p className="mt-1 flex items-center justify-between gap-4 text-[13px]">
            <span className="flex items-center gap-1.5 text-taupe-600">
              <span className="h-0.5 w-3 rounded bg-cocoa-900" />
              {t.overview.revenue}
            </span>
            <span className="font-semibold tabular-nums text-cocoa-900">
              {formatAmount(Math.round(active.revenue), currency, lang)}
            </span>
          </p>
          <p className="mt-0.5 flex items-center justify-between gap-4 text-[13px]">
            <span className="flex items-center gap-1.5 text-taupe-600">
              <span className="size-2 rounded-sm bg-sand-400" />
              {t.overview.ordersLabel}
            </span>
            <span className="font-semibold tabular-nums text-cocoa-900">{active.orders}</span>
          </p>
        </div>
      )}
    </div>
  );
}
