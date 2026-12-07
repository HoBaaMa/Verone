import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useAdminT } from "../i18n";

/**
 * Inline units-on-hand editor. Shows typed values immediately and commits
 * after a short pause, on blur or on Enter.
 */
export function StockStepper({
  value,
  name,
  onCommit,
}: {
  value: number;
  name: string;
  onCommit: (units: number) => void;
}) {
  const { t, fmt } = useAdminT();
  const [draft, setDraft] = useState(String(value));
  const timer = useRef<number | undefined>(undefined);
  const editing = useRef(false);

  // Follow outside changes (checkout, bulk actions) unless the field is being edited.
  useEffect(() => {
    if (!editing.current) setDraft(String(value));
  }, [value]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const commit = (raw: string) => {
    window.clearTimeout(timer.current);
    editing.current = false;
    const n = Math.max(0, Math.round(Number(raw)));
    if (!Number.isFinite(n) || raw.trim() === "") {
      setDraft(String(value));
      return;
    }
    setDraft(String(n));
    if (n !== value) onCommit(n);
  };

  const schedule = (next: string) => {
    editing.current = true;
    setDraft(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => commit(next), 700);
  };

  const step = (delta: number) => schedule(String(Math.max(0, (Number(draft) || 0) + delta)));

  return (
    <div
      dir="ltr"
      className="inline-flex h-8 items-center rounded-full border border-cream-200 bg-white"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={Number(draft) <= 0}
        aria-label={t.products.decrease}
        className="flex size-8 items-center justify-center rounded-full text-taupe-600 transition-colors hover:text-cocoa-900 disabled:opacity-35"
      >
        <Minus className="size-3.5" strokeWidth={2} />
      </button>
      <input
        type="number"
        min={0}
        inputMode="numeric"
        value={draft}
        onChange={(e) => schedule(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && commit(e.currentTarget.value)}
        aria-label={fmt(t.products.stockFor, { name })}
        className="h-8 w-11 bg-transparent text-center text-[13px] font-semibold tabular-nums text-cocoa-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => step(1)}
        aria-label={t.products.increase}
        className="flex size-8 items-center justify-center rounded-full text-taupe-600 transition-colors hover:text-cocoa-900"
      >
        <Plus className="size-3.5" strokeWidth={2} />
      </button>
    </div>
  );
}
