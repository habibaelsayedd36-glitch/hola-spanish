import type { UnitColor } from "./types";

export type UnitColorDef = {
  bg: string;
  border: string;
  soft: string;
  text: string;
  on: string;
  hex: string;
};

export const UNIT_COLORS: Record<UnitColor, UnitColorDef> = {
  violet: { bg: "bg-brand", border: "border-brand-dark", soft: "bg-brand-soft", text: "text-brand-ink", on: "text-white", hex: "#7a5cfa" },
  orange: { bg: "bg-tango", border: "border-tango-dark", soft: "bg-tango-soft", text: "text-tango-ink", on: "text-white", hex: "#ff8a3d" },
  sky: { bg: "bg-ocean", border: "border-ocean-dark", soft: "bg-ocean-soft", text: "text-ocean-ink", on: "text-white", hex: "#35b8ff" },
  pink: { bg: "bg-rose", border: "border-rose-dark", soft: "bg-rose-soft", text: "text-rose-ink", on: "text-white", hex: "#ff7ab6" },
  green: { bg: "bg-mint", border: "border-mint-dark", soft: "bg-mint-soft", text: "text-mint-ink", on: "text-white", hex: "#2fcb71" },
  amber: { bg: "bg-sun", border: "border-sun-dark", soft: "bg-sun-soft", text: "text-sun-ink", on: "text-[#2b2540]", hex: "#ffc53d" },
  red: { bg: "bg-coral", border: "border-coral-dark", soft: "bg-coral-soft", text: "text-coral-ink", on: "text-white", hex: "#ff4d5e" },
  teal: { bg: "bg-teal", border: "border-teal-dark", soft: "bg-teal-soft", text: "text-teal-ink", on: "text-white", hex: "#14b8a6" },
  indigo: { bg: "bg-indigo", border: "border-indigo-dark", soft: "bg-indigo-soft", text: "text-indigo-ink", on: "text-white", hex: "#6366f1" },
  plum: { bg: "bg-plum", border: "border-plum-dark", soft: "bg-plum-soft", text: "text-plum-ink", on: "text-white", hex: "#a855f7" },
};
