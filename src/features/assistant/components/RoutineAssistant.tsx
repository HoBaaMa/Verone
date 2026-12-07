import { useEffect, useRef, useState } from "react";
import { ArrowRight, RotateCcw, ScanFace, UsersRound, X } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useUiStore } from "@/store/uiStore";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/useT";

/**
 * "Ask Pretty" (بريتي) routine finder — DESIGN ONLY for now (homepage, both languages).
 * Sits in the inline-start corner: bottom-left in English, bottom-right in Arabic.
 * Screens: welcome → first question → sign-in prompt for signed-out shoppers.
 * No routine logic yet: answers are not stored and later steps aren't built.
 */

const asset = (file: string) => `${import.meta.env.BASE_URL}assets/assistant/${file}`;
const PORTRAIT = asset("pretty.webp");
const AVATAR = asset("pretty-avatar.webp");

const TOTAL_STEPS = 6;

type Topic = "analyse" | "skin" | "hair";
type Screen = { name: "welcome" } | { name: "question"; topic: Topic } | { name: "signin" };

export function RoutineAssistant() {
  const { m } = useT();
  const a = m.assistant;
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: "welcome" });
  const [picked, setPicked] = useState<string | null>(null);
  const user = useAuthStore((s) => s.user);
  const openAccountDrawer = useUiStore((s) => s.openAccountDrawer);
  const closeRef = useRef<HTMLButtonElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    launcherRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      launcherRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const restart = () => {
    setScreen({ name: "welcome" });
    setPicked(null);
  };
  const answer = (option: string) => {
    setPicked(option);
    // Answers are saved to the account, so signed-out shoppers are asked to sign in first.
    if (!user) setScreen({ name: "signin" });
  };

  return (
    <>
      {/* Launcher */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="routine-assistant"
        aria-label={open ? a.closeLabel : a.openLabel}
        className={cn(
          "fixed bottom-5 start-4 z-[60] flex items-center gap-2.5 rounded-full bg-cocoa-900 py-1.5 ps-1.5 pe-5 text-cream-50 shadow-[0_16px_32px_-14px_rgb(44_26_25/0.7)] transition-[translate,opacity] duration-300 ease-(--ease-out-soft) hover:-translate-y-0.5 motion-reduce:transition-none lg:start-6 lg:bottom-6",
          // On phones the sheet covers the bottom of the screen, so the launcher steps aside.
          open && "max-sm:pointer-events-none max-sm:translate-y-4 max-sm:opacity-0",
        )}
      >
        <span className="relative">
          <img
            src={AVATAR}
            alt=""
            width={160}
            height={160}
            className="size-10 rounded-full bg-cream-100 object-cover ring-2 ring-cream-50/90"
          />
          {!open && (
            <span className="absolute -top-0.5 -end-0.5 size-3 rounded-full bg-sale ring-2 ring-cocoa-900" />
          )}
        </span>
        <span className="text-[14px] font-semibold tracking-tight">{a.ask}</span>
      </button>

      {/* Phone backdrop */}
      <div
        aria-hidden
        onClick={close}
        className={cn(
          "fixed inset-0 z-[60] bg-cocoa-900/40 transition-opacity duration-300 sm:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      {/* Panel: bottom sheet on phones, floating card from sm up */}
      <section
        id="routine-assistant"
        role="dialog"
        aria-modal="false"
        aria-label={a.dialogLabel}
        inert={!open}
        aria-hidden={!open}
        className={cn(
          "fixed z-[61] flex flex-col overflow-hidden bg-white shadow-[0_32px_64px_-24px_rgb(44_26_25/0.55)] transition-[translate,opacity,scale] duration-400 ease-(--ease-out-soft) motion-reduce:transition-none",
          "inset-x-0 bottom-0 h-[88dvh] rounded-t-3xl",
          "sm:inset-x-auto sm:start-4 sm:bottom-24 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[380px] sm:origin-bottom-left sm:rounded-3xl rtl:sm:origin-bottom-right lg:start-6 lg:bottom-[5.5rem]",
          open
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "pointer-events-none translate-y-full opacity-0 sm:translate-y-3 sm:scale-95",
        )}
      >
        <AssistantHeader closeRef={closeRef} onRestart={restart} onClose={close} />

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6">
          {screen.name === "welcome" && (
            <Welcome onPick={(topic) => setScreen({ name: "question", topic })} />
          )}
          {screen.name === "question" && (
            <Question topic={screen.topic} picked={picked} onAnswer={answer} />
          )}
          {screen.name === "signin" && (
            <SignInPrompt
              onSignIn={() => openAccountDrawer("signIn")}
              onCreate={() => openAccountDrawer("createAccount")}
            />
          )}
        </div>
      </section>
    </>
  );
}

function AssistantHeader({
  closeRef,
  onRestart,
  onClose,
}: {
  closeRef: React.RefObject<HTMLButtonElement | null>;
  onRestart: () => void;
  onClose: () => void;
}) {
  const { m } = useT();
  const iconButton =
    "grid size-9 place-items-center rounded-full bg-white/10 text-cream-50 transition-colors hover:bg-white/20";
  return (
    <header className="flex items-center gap-3 bg-gradient-to-br from-cocoa-900 to-[#4a2c26] px-4 py-3.5 text-cream-50 rtl:bg-gradient-to-bl">
      <img
        src={AVATAR}
        alt=""
        width={160}
        height={160}
        className="size-11 rounded-full bg-cream-100 object-cover ring-2 ring-cream-50/80"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[16px] leading-tight font-semibold tracking-tight">{m.assistant.name}</p>
        <p className="text-[12.5px] text-cream-50/65">{m.assistant.subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onRestart}
        aria-label={m.assistant.restart}
        className={iconButton}
      >
        <RotateCcw className="size-4" strokeWidth={1.75} />
      </button>
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label={m.common.close}
        className={iconButton}
      >
        <X className="size-4" strokeWidth={1.75} />
      </button>
    </header>
  );
}

function Welcome({ onPick }: { onPick: (topic: Topic) => void }) {
  const { m } = useT();
  const a = m.assistant;
  const option =
    "group flex h-14 w-full items-center gap-3 rounded-2xl px-5 text-start text-[15px] font-semibold tracking-tight transition-colors";
  return (
    <div className="animate-page-in motion-reduce:animate-none">
      <img
        src={PORTRAIT}
        alt={a.portraitAlt}
        width={480}
        height={480}
        className="mx-auto size-40 rounded-full object-cover"
      />
      <p className="mt-5 max-w-[85%] rounded-2xl rounded-ss-md bg-cream-100 px-4 py-3 text-[14.5px] leading-relaxed text-cocoa-900">
        {a.greeting}
      </p>
      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => onPick("analyse")}
          className={cn(option, "bg-cocoa-900 text-cream-50 hover:bg-cocoa-700")}
        >
          <ScanFace className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
          <span className="flex-1">{a.analyse}</span>
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </button>
        <button
          type="button"
          onClick={() => onPick("skin")}
          className={cn(option, "border border-sand-300 bg-cream-50 hover:border-cocoa-900")}
        >
          <span className="flex-1">{a.skinRoutine}</span>
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </button>
        <button
          type="button"
          onClick={() => onPick("hair")}
          className={cn(option, "border border-cream-200 bg-white hover:border-cocoa-900")}
        >
          <span className="flex-1">{a.hairRoutine}</span>
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </button>
      </div>
    </div>
  );
}

function Question({
  topic,
  picked,
  onAnswer,
}: {
  topic: Topic;
  picked: string | null;
  onAnswer: (option: string) => void;
}) {
  const { m, fmt } = useT();
  const a = m.assistant;
  const prompt = topic === "hair" ? a.hairQuestion : a.skinQuestion;
  const options = topic === "hair" ? a.hairOptions : a.skinOptions;
  const step = 1;
  return (
    <div className="animate-page-in motion-reduce:animate-none">
      <div
        role="progressbar"
        aria-label={a.progress}
        aria-valuemin={1}
        aria-valuemax={TOTAL_STEPS}
        aria-valuenow={step}
        className="h-1.5 overflow-hidden rounded-full bg-cream-200"
      >
        <div
          className="h-full rounded-full bg-cocoa-900"
          style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
        />
      </div>
      <p className="mt-4 text-[11px] font-semibold tracking-[0.18em] text-taupe-500 uppercase">
        {fmt(a.step, { step, total: TOTAL_STEPS })}
      </p>
      <div className="mt-3 flex items-end gap-2">
        <img
          src={AVATAR}
          alt=""
          width={160}
          height={160}
          className="size-7 rounded-full object-cover"
        />
        <p className="rounded-2xl rounded-es-md bg-cream-100 px-4 py-3 text-[14.5px] text-cocoa-900">
          {prompt}
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={prompt}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onAnswer(option)}
            aria-pressed={picked === option}
            className={cn(
              "h-11 rounded-full border px-5 text-[14px] font-medium transition-colors",
              picked === option
                ? "border-cocoa-900 bg-cocoa-900 text-cream-50"
                : "border-sand-300 bg-white hover:border-cocoa-900",
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function SignInPrompt({ onSignIn, onCreate }: { onSignIn: () => void; onCreate: () => void }) {
  const { m } = useT();
  const a = m.assistant;
  return (
    <div className="flex animate-page-in flex-col items-center px-2 pt-6 text-center motion-reduce:animate-none">
      <span className="grid size-14 place-items-center rounded-full bg-cream-100 text-cocoa-900">
        <UsersRound className="size-6" strokeWidth={1.6} aria-hidden />
      </span>
      <h2 className="mt-5 text-[20px] font-semibold tracking-tight">{a.signInTitle}</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-taupe-600">{a.signInBody}</p>
      <div className="mt-6 flex w-full flex-col gap-2.5 min-[360px]:flex-row min-[360px]:justify-center">
        <button
          type="button"
          onClick={onSignIn}
          className="h-12 rounded-full bg-cocoa-900 px-7 text-[12.5px] font-semibold tracking-[0.12em] text-cream-50 uppercase transition-colors hover:bg-cocoa-700"
        >
          {a.signIn}
        </button>
        <button
          type="button"
          onClick={onCreate}
          className="h-12 rounded-full border border-sand-300 px-6 text-[12.5px] font-semibold tracking-[0.12em] uppercase transition-colors hover:border-cocoa-900"
        >
          {a.createAccount}
        </button>
      </div>
      <p className="mt-5 text-[12.5px] text-taupe-500">{a.signInNote}</p>
    </div>
  );
}
