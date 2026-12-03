"use client";

import { useState } from "react";
import { useApp, PageHeader } from "./AppShell";
import { VARIANT_CATEGORIES, VARIANT_NOTES } from "@/lib/content/variants";
import { Btn, Card, Es, SectionTitle, cn } from "./ui";

export default function VariantsView() {
  const { state, day, api, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const current = state.profile.variant === "latam" ? "latam" : "es";

  const choose = async (variant: "es" | "latam") => {
    if (variant === current || busy) return;
    setBusy(true);
    try {
      await api("/api/me", { variant, day }, "PATCH");
      toast(
        variant === "es"
          ? "تم اختيار لهجة إسبانيا — النطق الصوتي سيستخدم صوتاً إسبانياً"
          : "تم اختيار لهجة أمريكا اللاتينية — النطق الصوتي سيستخدم صوتاً لاتينياً",
        "ok",
      );
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="اللهجات"
        subtitle="الإسبانية تختلف بين إسبانيا وأمريكا اللاتينية — اختر ما يناسبك"
        icon={<span className="text-3xl">🌎</span>}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            { id: "es", flag: "🇪🇸", title: "إسبانيا", desc: "الفصحى القياسية · vosotros · نطق z بالثاء" },
            { id: "latam", flag: "🌎", title: "أمريكا اللاتينية", desc: "المكسيك، الأرجنتين، كولومبيا · ustedes · نطق s" },
          ] as const
        ).map((v) => (
          <button
            key={v.id}
            type="button"
            disabled={busy}
            onClick={() => void choose(v.id)}
            className={cn(
              "card flex items-center gap-3 p-4 text-start transition",
              current === v.id ? "border-brand bg-brand-soft" : "hover:border-brand/40",
            )}
          >
            <span className="text-4xl">{v.flag}</span>
            <div className="min-w-0 flex-1">
              <div className="font-extrabold">{v.title}</div>
              <div className="text-sm text-muted">{v.desc}</div>
            </div>
            {current === v.id ? (
              <span className="rounded-full bg-brand px-3 py-1 text-xs font-extrabold text-white">
                مختارة
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {VARIANT_NOTES.map((n, i) => (
          <Card key={i}>
            <div className="font-extrabold text-brand-ink">{n.title}</div>
            <p className="mt-1 text-sm leading-relaxed text-muted">{n.body}</p>
          </Card>
        ))}
      </div>

      {VARIANT_CATEGORIES.map((cat) => (
        <section key={cat.title} className="mt-6">
          <SectionTitle>
            {cat.icon} {cat.title}
          </SectionTitle>
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[26rem] border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border-b-2 border-sand px-3 py-2.5 text-start font-extrabold text-muted">
                    المعنى
                  </th>
                  <th
                    className={cn(
                      "border-b-2 border-sand px-3 py-2.5 text-start font-extrabold",
                      current === "es" ? "bg-brand-soft text-brand-ink" : "text-muted",
                    )}
                  >
                    🇪🇸 إسبانيا
                  </th>
                  <th
                    className={cn(
                      "border-b-2 border-sand px-3 py-2.5 text-start font-extrabold",
                      current === "latam" ? "bg-brand-soft text-brand-ink" : "text-muted",
                    )}
                  >
                    🌎 أمريكا اللاتينية
                  </th>
                </tr>
              </thead>
              <tbody>
                {cat.pairs.map((p, i) => (
                  <tr key={i} className="odd:bg-paper/60">
                    <td className="border-b border-sand/60 px-3 py-2 font-bold">{p.ar}</td>
                    <td
                      className={cn(
                        "border-b border-sand/60 px-3 py-2",
                        current === "es" && "bg-brand-soft/50",
                      )}
                    >
                      <Es className="font-bold">{p.es}</Es>
                    </td>
                    <td
                      className={cn(
                        "border-b border-sand/60 px-3 py-2",
                        current === "latam" && "bg-brand-soft/50",
                      )}
                    >
                      <Es className="font-bold">{p.latam}</Es>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      ))}

      <div className="mt-6 text-center">
        <Btn variant="white" onClick={() => window.history.back()}>
          رجوع
        </Btn>
      </div>
    </div>
  );
}
