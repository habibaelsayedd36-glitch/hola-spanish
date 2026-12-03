"use client";

import { CheckCircle2, Clock } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { STORIES } from "@/lib/content/stories";
import { Card, Es, cn } from "./ui";

export default function StoriesView() {
  const { state, go } = useApp();
  return (
    <div>
      <PageHeader
        title="القصص"
        subtitle="اقرأ قصصاً قصيرة، اضغط على أي كلمة لترى معناها، ثم اختبر فهمك"
        icon={<span className="text-3xl">📖</span>}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {STORIES.map((s) => {
          const best = state.stories[s.id];
          const tone =
            s.level === "A1"
              ? "bg-mint-soft text-mint-ink"
              : s.level === "A2"
                ? "bg-ocean-soft text-ocean-ink"
                : "bg-brand-soft text-brand-ink";
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => go("story", s.id)}
              className="card flex flex-col gap-2 p-4 text-start transition hover:-translate-y-0.5 hover:border-brand/40"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-paper text-3xl">
                  {s.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <Es className="text-lg font-extrabold leading-tight">{s.title}</Es>
                  <div className="font-bold text-muted">{s.titleAr}</div>
                </div>
              </div>
              <p className="text-sm text-muted">{s.intro}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold", tone)}>
                  {s.level}
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-muted">
                  <Clock size={13} /> {s.minutes} د
                </span>
                <span className="text-xs font-bold text-muted">{s.lines.length} جمل</span>
                {best !== undefined ? (
                  <span className="ms-auto flex items-center gap-1 text-xs font-extrabold text-mint-ink">
                    <CheckCircle2 size={15} /> {best}/{s.questions.length}
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
      <Card className="mt-4 text-sm leading-relaxed text-muted">
        💡 نصيحة: اقرأ القصة مرة بدون ترجمة، واضغط على الكلمات التي لا تعرفها فقط. في القراءة
        الثانية استمع إلى القصة كاملة بالضغط على «اقرأ لي».
      </Card>
    </div>
  );
}
