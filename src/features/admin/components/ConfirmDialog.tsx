import { useEffect, useId, useRef, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAdminT } from "../i18n";

/** Modal confirmation for destructive or irreversible actions. */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  tone = "danger",
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: ReactNode;
  body: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "neutral";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useAdminT();
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Latest handler without re-running the open effect (which would steal focus) on every render.
  const cancel = useRef(onCancel);
  cancel.current = onCancel;

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    // Focus the safe choice first.
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cancel.current();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center p-4 sm:items-center">
      <div
        className="absolute inset-0 bg-cocoa-900/35 backdrop-blur-[2px] animate-[page-in_200ms_ease-out_backwards]"
        onClick={onCancel}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-[420px] rounded-3xl bg-white p-6 shadow-[0_32px_64px_-24px_rgb(44_26_25/0.45)] animate-page-in"
      >
        <span
          className={cn(
            "flex size-11 items-center justify-center rounded-full",
            tone === "danger" ? "bg-sale/10 text-[#b8343a]" : "bg-cream-100 text-cocoa-700",
          )}
        >
          <AlertTriangle className="size-5" strokeWidth={1.75} />
        </span>
        <h2 id={titleId} className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-cocoa-900">
          {title}
        </h2>
        <div className="mt-2 text-[13.5px] leading-relaxed text-taupe-600">{body}</div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="h-11 rounded-full border border-cream-200 px-5 text-[13.5px] font-medium text-cocoa-900 transition-colors hover:bg-cream-100"
          >
            {cancelLabel ?? t.common.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={cn(
              "h-11 rounded-full px-5 text-[13.5px] font-medium text-white transition-colors disabled:opacity-60",
              tone === "danger" ? "bg-[#c43b40] hover:bg-[#a92f34]" : "bg-cocoa-900 hover:bg-cocoa-700",
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
