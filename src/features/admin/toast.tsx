import { useEffect } from "react";
import { create } from "zustand";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAdminT } from "./i18n";

interface Toast {
  id: number;
  message: string;
  tone: "success" | "error";
}

interface ToastState {
  toasts: Toast[];
  push: (message: string, tone?: Toast["tone"]) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useToasts = create<ToastState>()((set) => ({
  toasts: [],
  push: (message, tone = "success") =>
    // Newest last; keep at most three on screen.
    set((s) => ({ toasts: [...s.toasts, { id: nextId++, message, tone }].slice(-3) })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Shows a confirmation toast; callable from event handlers outside React render. */
export const toast = (message: string, tone?: Toast["tone"]) =>
  useToasts.getState().push(message, tone);

function ToastItem({ item }: { item: Toast }) {
  const { t } = useAdminT();
  const dismiss = useToasts((s) => s.dismiss);
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(item.id), 4200);
    return () => window.clearTimeout(timer);
  }, [item.id, dismiss]);
  const Icon = item.tone === "success" ? CheckCircle2 : CircleAlert;
  return (
    <li
      role="status"
      className="pointer-events-auto flex w-full items-center gap-3 rounded-2xl bg-cocoa-900 py-3 ps-4 pe-2 text-[13.5px] text-white shadow-[0_24px_48px_-16px_rgb(44_26_25/0.5)] animate-page-in"
    >
      <Icon
        className={cn("size-[18px] shrink-0", item.tone === "success" ? "text-[#a9cfa8]" : "text-[#ff9b9e]")}
        strokeWidth={2}
        aria-hidden
      />
      <span className="min-w-0 flex-1 leading-snug">{item.message}</span>
      <button
        type="button"
        onClick={() => dismiss(item.id)}
        aria-label={t.toast.dismiss}
        className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="size-4" />
      </button>
    </li>
  );
}

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <ol
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[120] flex flex-col items-center gap-2 sm:inset-x-auto sm:end-6 sm:bottom-6 sm:w-[380px]"
    >
      {toasts.map((item) => (
        <ToastItem key={item.id} item={item} />
      ))}
    </ol>
  );
}
