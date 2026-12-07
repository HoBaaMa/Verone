import { Fragment } from "react";
import { useDir, useLang } from "@/i18n/useLang";
import { Sparkle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/useT";
import { contentService } from "@/services";
import { useAsync } from "@/lib/useAsync";
import { useContentStore } from "@/store/contentStore";

/** Repeats of the message set per half; enough to overfill ultra-wide screens. */
const REPEATS = 4;

function Run({ hidden, messages }: { hidden?: boolean; messages: string[] }) {
  const dir = useDir();
  return (
    <div aria-hidden className={cn("flex shrink-0 items-center", hidden && "motion-reduce:hidden")}>
      {Array.from({ length: REPEATS }, (_, i) => (
        <Fragment key={i}>
          {messages.map((message, j) => (
            <span key={j} className="flex shrink-0 items-center">
              {/* The track is LTR for the loop; each message follows the page direction. */}
              <span dir={dir} className="px-6 whitespace-nowrap sm:px-8">
                {message}
              </span>
              <Sparkle className="size-3.5 shrink-0 fill-current text-sand-400" strokeWidth={0} />
            </span>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

/**
 * Decorative, continuously scrolling promo strip with announcements managed in
 * the dashboard. Two identical halves let the -50% marquee keyframe loop seamlessly.
 */
export function DealsTicker() {
  const { m } = useT();
  const lang = useLang();
  const ticker = useContentStore((s) => s.ticker);
  const { data } = useAsync(() => contentService.getTickerMessages(lang), [lang, ticker]);
  const messages = data?.length ? data : null;
  if (!messages) return null;
  return (
    <section
      dir="ltr"
      aria-label={messages.join(" · ") || m.home.ticker}
      className="mt-12 w-full overflow-hidden bg-cocoa-900 sm:mt-16 text-cream-50"
    >
      <div
        className="flex w-max animate-marquee py-4 text-[clamp(1.125rem,2vw,1.5rem)] font-semibold tracking-[-0.02em] motion-reduce:animate-none sm:py-5"
        style={{ animationDuration: `${Math.max(30, messages.length * 18)}s` }}
      >
        <Run messages={messages} />
        <Run hidden messages={messages} />
      </div>
    </section>
  );
}
