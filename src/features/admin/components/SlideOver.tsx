import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { drawerOverlayTransition, drawerPanelTransition } from "@/lib/drawerMotion";

/**
 * Right-hand (inline-end) slide-over for editors and detail views. Sits under
 * the order drawer so an order can open on top of, say, a customer.
 */
export function SlideOver({
  open,
  onClose,
  title,
  subtitle,
  closeLabel,
  footer,
  children,
  width = "sm:w-[540px]",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  closeLabel: string;
  footer?: ReactNode;
  children: ReactNode;
  width?: string;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // Let a dialog or the order drawer on top handle Escape first.
      if (e.key === "Escape" && !document.querySelector('[role="alertdialog"], [aria-modal="true"][data-top]'))
        close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={cn("fixed inset-0 z-[85]", !open && "pointer-events-none")} aria-hidden={!open}>
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-cocoa-900/30 backdrop-blur-[2px]",
          drawerOverlayTransition,
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        inert={!open}
        className={cn(
          "absolute inset-y-0 end-0 flex w-full flex-col bg-white shadow-[-24px_0_48px_-24px_rgb(44_26_25/0.3)] sm:rounded-s-3xl",
          width,
          drawerPanelTransition,
          open ? "visible translate-x-0" : "invisible translate-x-full rtl:-translate-x-full",
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-cream-200 px-6 pb-5 pt-6">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-[20px] font-semibold tracking-[-0.02em] text-cocoa-900">
              {title}
            </h2>
            {subtitle && <div className="mt-1 text-[13px] text-taupe-600">{subtitle}</div>}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-cream-200 text-cocoa-900 transition-colors hover:bg-cream-100"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">{open && children}</div>
        {footer && open && <footer className="border-t border-cream-200 px-6 py-4">{footer}</footer>}
      </aside>
    </div>
  );
}
