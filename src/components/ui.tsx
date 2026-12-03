"use client";

import {
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { Turtle, Volume2, X } from "lucide-react";
import { speak, speakSlow, sfx } from "@/lib/audio";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

const VARIANTS = {
  brand: "bg-brand text-white border-brand-dark hover:brightness-105",
  mint: "bg-mint text-white border-mint-dark hover:brightness-105",
  coral: "bg-coral text-white border-coral-dark hover:brightness-105",
  sun: "bg-sun text-[#2b2540] border-sun-dark hover:brightness-105",
  ocean: "bg-ocean text-white border-ocean-dark hover:brightness-105",
  white: "bg-surface text-ink border-sand hover:bg-paper",
  soft: "bg-brand-soft text-brand-ink border-brand/25 hover:brightness-98",
  ghost: "bg-transparent text-ink border-transparent hover:bg-sand/60",
} as const;

const SIZES = {
  sm: "px-3 py-1.5 text-sm rounded-xl",
  md: "px-5 py-2.5 text-base rounded-2xl",
  lg: "px-6 py-3.5 text-lg rounded-2xl",
} as const;

export type BtnVariant = keyof typeof VARIANTS;

export function Btn({
  variant = "brand",
  size = "md",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: keyof typeof SIZES }) {
  return (
    <button
      type="button"
      className={cn("btn3d", VARIANTS[variant], SIZES[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("card p-4 sm:p-5", className)}>{children}</div>;
}

export function Progress({
  value,
  color = "bg-mint",
  className,
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-3.5 w-full overflow-hidden rounded-full bg-sand", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", color)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Chip({
  active,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition",
        active
          ? "border-brand bg-brand text-white"
          : "border-sand bg-surface text-ink hover:border-brand/40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Es({
  children,
  className,
  block,
}: {
  children: ReactNode;
  className?: string;
  block?: boolean;
}) {
  const Tag = block ? "div" : "span";
  return (
    <Tag
      dir="ltr"
      lang="es"
      className={cn("font-es", block ? "block" : "inline-block", className)}
      style={{ unicodeBidi: "isolate" }}
    >
      {children}
    </Tag>
  );
}

export function AudioBtn({
  text,
  className,
  size = "md",
  slow,
}: {
  text: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  slow?: boolean;
}) {
  const [on, setOn] = useState(false);
  const dims =
    size === "lg" ? "h-14 w-14" : size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const icon = size === "lg" ? 28 : size === "sm" ? 16 : 20;
  return (
    <button
      type="button"
      aria-label={slow ? "استمع ببطء" : "استمع"}
      onClick={(e) => {
        e.stopPropagation();
        setOn(true);
        const done = () => setOn(false);
        if (slow) speakSlow(text, done);
        else speak(text, { onEnd: done });
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-b-4 transition active:translate-y-[2px]",
        slow
          ? "border-ocean-dark bg-ocean text-white"
          : on
            ? "border-brand-dark bg-brand text-white"
            : "border-sand bg-surface text-brand hover:bg-brand-soft",
        dims,
        className,
      )}
    >
      {slow ? <Turtle size={icon} /> : <Volume2 size={icon} />}
    </button>
  );
}

export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-2 leading-relaxed", className)}>
      {text.split("\n").map((para, i) => (
        <p key={i}>
          {para.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
            seg.startsWith("**") && seg.endsWith("**") ? (
              <b key={j} className="font-extrabold text-brand-ink">
                <Es>{seg.slice(2, -2)}</Es>
              </b>
            ) : (
              <span key={j}>{seg}</span>
            ),
          )}
        </p>
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  children,
  maxW = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  maxW?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className={cn(
          "animate-pop max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border-2 border-sand bg-surface p-5 sm:rounded-3xl",
          maxW,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="text-xl font-extrabold">{title}</h3>
      <button
        type="button"
        onClick={onClose}
        aria-label="إغلاق"
        className="rounded-full p-1.5 text-muted hover:bg-sand/60 hover:text-ink"
      >
        <X size={22} />
      </button>
    </div>
  );
}

export function Ring({
  value,
  max,
  size = 56,
  color = "var(--color-mint)",
}: {
  value: number;
  max: number;
  size?: number;
  color?: string;
}) {
  const stroke = size >= 80 ? 9 : 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-sand)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        className="transition-all duration-700"
      />
    </svg>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-lg font-extrabold sm:text-xl">{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon: string;
  title: string;
  desc: string;
  action?: ReactNode;
}) {
  return (
    <Card className="text-center">
      <div className="mx-auto mb-2 text-5xl">{icon}</div>
      <h3 className="text-lg font-extrabold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{desc}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </Card>
  );
}

export function Skeleton() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4">
      <div className="h-24 animate-pulse rounded-3xl bg-sand/70" />
      <div className="h-40 animate-pulse rounded-3xl bg-sand/70" />
      <div className="h-40 animate-pulse rounded-3xl bg-sand/70" />
    </div>
  );
}

export function click(): void {
  sfx("click");
}
