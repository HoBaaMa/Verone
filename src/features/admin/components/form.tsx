import { useId, useState, type ReactNode } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Card } from "./ui";

export const inputClass = (error?: string) =>
  cn(
    "h-11 w-full rounded-xl border bg-white px-3.5 text-[14px] text-cocoa-900 outline-none transition-colors placeholder:text-taupe-500 focus:border-cocoa-900",
    error ? "border-sale" : "border-cream-200 hover:border-sand-300",
  );

export const textareaClass = (error?: string) =>
  cn(inputClass(error), "h-auto min-h-[112px] resize-y py-3 leading-relaxed");

/** Label, control, then either the error or a hint. Pass the control's id as `id`. */
export function Field({
  id,
  label,
  hint,
  error,
  aside,
  children,
}: {
  id?: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  /** Right-aligned extra beside the label (e.g. "Optional"). */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-cocoa-900">
          {label}
        </label>
        {aside && <span className="text-[11.5px] text-taupe-500">{aside}</span>}
      </div>
      {children}
      {error ? (
        <p id={id && `${id}-msg`} className="text-[12px] text-[#c43b40]">
          {error}
        </p>
      ) : (
        hint && (
          <p id={id && `${id}-msg`} className="text-[12px] text-taupe-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function SelectInput({
  id,
  value,
  onChange,
  children,
  error,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  error?: string;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={cn(inputClass(error), "appearance-none pe-10")}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-taupe-500" />
    </div>
  );
}

/** Accessible on/off switch with a label and optional description. */
export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="cursor-pointer text-[13.5px] font-medium text-cocoa-900">
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-[12px] leading-snug text-taupe-500">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors",
          checked ? "bg-cocoa-900" : "bg-cream-200",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-[inset-inline-start] duration-200",
            checked ? "start-[18px]" : "start-0.5",
          )}
        />
      </button>
    </div>
  );
}

/** Multi-select as toggle pills. */
export function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T[];
  onChange: (value: T[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2.5 flex w-full items-baseline justify-between text-[13px] font-medium text-cocoa-900">
        {label}
        {value.length > 0 && (
          <span className="text-[11.5px] font-normal tabular-nums text-taupe-500">
            {value.length}
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[12.5px] font-medium transition-colors",
                on
                  ? "border-cocoa-900 bg-cocoa-900 text-white"
                  : "border-cream-200 bg-white text-taupe-600 hover:border-sand-300 hover:text-cocoa-900",
              )}
            >
              {on && <Check className="size-3" strokeWidth={2.5} aria-hidden />}
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Free-text tags: Enter or comma adds, × or Backspace on empty removes. */
export function ChipInput({
  id,
  value,
  onChange,
  placeholder,
  removeLabel,
  dir,
}: {
  id?: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  removeLabel: (name: string) => string;
  dir?: "ltr" | "rtl";
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const next = draft.trim().replace(/,$/, "").trim();
    if (next && !value.some((v) => v.toLowerCase() === next.toLowerCase())) onChange([...value, next]);
    setDraft("");
  };
  return (
    <div
      dir={dir}
      className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-cream-200 bg-white p-1.5 transition-colors focus-within:border-cocoa-900 hover:border-sand-300"
    >
      {value.map((v) => (
        <span
          key={v}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-cream-100 ps-3 pe-1 text-[12.5px] font-medium text-cocoa-900"
        >
          {v}
          <button
            type="button"
            onClick={() => onChange(value.filter((x) => x !== v))}
            aria-label={removeLabel(v)}
            className="flex size-6 items-center justify-center rounded-full text-taupe-500 transition-colors hover:bg-cream-200 hover:text-cocoa-900"
          >
            <X className="size-3" strokeWidth={2.25} />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={add}
        placeholder={value.length ? "" : placeholder}
        className="h-8 min-w-[160px] flex-1 bg-transparent px-2 text-[13.5px] text-cocoa-900 outline-none placeholder:text-taupe-500"
      />
    </div>
  );
}

/** Editor section card with a title and optional lead line. */
export function SectionCard({
  title,
  lead,
  action,
  children,
  className,
}: {
  title: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-cocoa-900">{title}</h2>
          {lead && <p className="mt-1 text-[12.5px] leading-snug text-taupe-500">{lead}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
