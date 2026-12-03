"use client";

import { useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { WRITING_PROMPTS, WRITING_BY_ID } from "@/lib/content/writing";
import { sfx } from "@/lib/audio";
import { AudioBtn, Btn, Card, Es, Ring, cn } from "./ui";
import { Mascot } from "./Mascot";

type Result = {
  score: number;
  words: number;
  xp: number;
  checks: { label: string; ok: boolean; hint: string }[];
  ai: { corrected: string; notes: string[] } | null;
};

const LEVEL_TONE: Record<string, string> = {
  A1: "bg-mint-soft text-mint-ink",
  A2: "bg-ocean-soft text-ocean-ink",
  B1: "bg-brand-soft text-brand-ink",
  B2: "bg-plum-soft text-plum-ink",
};

export default function WritingView() {
  const { state, day, api, toast } = useApp();
  const [promptId, setPromptId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [showModel, setShowModel] = useState(false);
  const prompt = promptId ? WRITING_BY_ID[promptId] : null;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const submit = async () => {
    if (!prompt || busy) return;
    setBusy(true);
    try {
      const res = await api<{
        xpGained: number;
        score: number;
        words: number;
        checks: Result["checks"];
        ai: Result["ai"];
      }>("/api/writing", { promptId: prompt.id, text, day, seconds: 120 });
      setResult({
        score: res.score,
        words: res.words,
        xp: res.xpGained,
        checks: res.checks,
        ai: res.ai ?? null,
      });
      sfx(res.score >= 60 ? "complete" : "click");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(false);
    }
  };

  if (!prompt) {
    return (
      <div>
        <PageHeader
          title="الكتابة"
          subtitle="اكتب فقرة قصيرة بالإسبانية واحصل على تقييم فوري حسب معايير واضحة"
          icon={<span className="text-3xl">✍️</span>}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {WRITING_PROMPTS.map((p) => {
            const best = state.writing[p.id];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPromptId(p.id);
                  setText("");
                  setResult(null);
                  setShowModel(false);
                }}
                className="card flex flex-col gap-2 p-4 text-start transition hover:-translate-y-0.5 hover:border-brand/40"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paper text-2xl">
                    {p.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold">{p.title}</div>
                    <div className="text-xs font-bold text-muted">{p.minWords} كلمة على الأقل</div>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-extrabold",
                      LEVEL_TONE[p.level],
                    )}
                  >
                    {p.level}
                  </span>
                </div>
                <p className="text-sm text-muted">{p.task}</p>
                {best !== undefined ? (
                  <div className="text-xs font-extrabold text-mint-ink">أفضل نتيجة: {best}%</div>
                ) : null}
              </button>
            );
          })}
        </div>
        <Card className="mt-4 text-sm leading-relaxed text-muted">
          💡 لا تقلق بشأن الأخطاء الإملائية البسيطة. الهدف هو استخدام التراكيب التي تعلّمتها. اكتب
          أولاً ثم راجع الإجابة النموذجية وقارن.
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPromptId(null)}
          aria-label="رجوع"
          className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
        >
          <ArrowRight size={24} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="font-extrabold">
            {prompt.icon} {prompt.title}
          </div>
          <div className="text-xs font-bold text-muted">المستوى {prompt.level}</div>
        </div>
      </div>

      {!result ? (
        <>
          <Card>
            <div className="font-bold">{prompt.task}</div>
            <div className="mt-2 text-xs font-bold text-muted">
              اكتب {prompt.minWords} كلمة على الأقل · معايير التقييم: {prompt.criteria.length}
            </div>
          </Card>
          <textarea
            dir="ltr"
            lang="es"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            placeholder="Escribe aquí tu texto en español..."
            className="mt-3 w-full rounded-2xl border-2 border-sand bg-surface p-4 font-es text-lg font-bold outline-none focus:border-brand"
          />
          <div className="mt-2 flex items-center justify-between text-sm font-bold text-muted">
            <span>
              عدد الكلمات:{" "}
              <span className={cn(words >= prompt.minWords ? "text-mint-ink" : "text-coral-ink")}>
                {words}
              </span>{" "}
              / {prompt.minWords}
            </span>
            <button
              type="button"
              onClick={() => setShowModel((s) => !s)}
              className="underline hover:text-ink"
            >
              {showModel ? "إخفاء المثال" : "أريد مثالاً"}
            </button>
          </div>
          {showModel ? (
            <Card className="mt-2">
              <div className="flex items-start gap-2">
                <AudioBtn text={prompt.model} size="sm" className="mt-0.5" />
                <div>
                  <Es className="font-bold">{prompt.model}</Es>
                  <div className="text-sm text-muted">{prompt.modelAr}</div>
                </div>
              </div>
            </Card>
          ) : null}
          <Btn
            size="lg"
            className="mt-4 w-full"
            disabled={busy || text.trim().length < 10}
            onClick={() => void submit()}
          >
            {busy ? "جارٍ التصحيح..." : "أرسل النص"}
          </Btn>
        </>
      ) : (
        <div>
          <Card className="text-center">
            <div className="flex items-center justify-center gap-4">
              <Ring
                value={result.score}
                max={100}
                size={96}
                color={result.score >= 75 ? "var(--color-mint)" : "var(--color-sun)"}
              />
              <div className="text-start">
                <div className="text-3xl font-extrabold">{result.score}%</div>
                <div className="text-sm font-bold text-muted">
                  {result.words} كلمة · +{result.xp} XP
                </div>
              </div>
            </div>
            <Mascot
              mood={result.score >= 75 ? "cheer" : "idle"}
              size={90}
              className="mx-auto mt-2"
            />
          </Card>

          <div className="mt-4 space-y-2">
            {result.checks.map((c, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-start gap-2.5 rounded-2xl border-2 p-3",
                  c.ok ? "border-mint/50 bg-mint-soft" : "border-coral/50 bg-coral-soft",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white",
                    c.ok ? "bg-mint" : "bg-coral",
                  )}
                >
                  {c.ok ? <Check size={15} /> : <X size={15} />}
                </span>
                <div>
                  <div className="font-extrabold">{c.label}</div>
                  {!c.ok ? <div className="text-sm text-muted">💡 {c.hint}</div> : null}
                </div>
              </div>
            ))}
          </div>

          {result.ai ? (
            <Card className="mt-4 border-brand/30 bg-brand-soft/50">
              <div className="font-extrabold text-brand-ink">✏️ تصحيح المعلم الذكي</div>
              <Es className="mt-1 font-bold">{result.ai.corrected}</Es>
              {result.ai.notes.length ? (
                <ul className="mt-2 space-y-1 text-sm text-muted">
                  {result.ai.notes.map((n, i) => (
                    <li key={i}>• {n}</li>
                  ))}
                </ul>
              ) : null}
            </Card>
          ) : null}

          <Card className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold">الإجابة النموذجية</div>
              <button
                type="button"
                onClick={() => setShowModel((s) => !s)}
                className="text-sm font-bold text-brand-ink underline"
              >
                {showModel ? "إخفاء" : "إظهار"}
              </button>
            </div>
            {showModel ? (
              <div className="mt-2 flex items-start gap-2">
                <AudioBtn text={prompt.model} size="sm" className="mt-0.5" />
                <div>
                  <Es className="font-bold">{prompt.model}</Es>
                  <div className="text-sm text-muted">{prompt.modelAr}</div>
                </div>
              </div>
            ) : null}
          </Card>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Btn
              size="lg"
              className="flex-1"
              onClick={() => {
                setResult(null);
                setText("");
                setShowModel(false);
              }}
            >
              اكتب من جديد
            </Btn>
            <Btn size="lg" variant="white" className="flex-1" onClick={() => setPromptId(null)}>
              موضوع آخر
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
