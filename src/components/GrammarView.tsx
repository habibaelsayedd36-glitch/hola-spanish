"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { GRAMMAR, GRAMMAR_BY_ID, GRAMMAR_LESSONS, LESSON_BY_ID } from "@/lib/content";
import {
  GRAMMAR_CATEGORIES,
  GRAMMAR_LEVELS,
  type GrammarCategory,
} from "@/lib/content/grammar-types";
import { sfx } from "@/lib/audio";
import { AudioBtn, Btn, Card, Chip, Es, Progress, RichText, SectionTitle, cn } from "./ui";
import { Mascot } from "./Mascot";

const MASTERY = 75;

const LEVEL_TONE: Record<string, string> = {
  A1: "bg-mint-soft text-mint-ink",
  A2: "bg-ocean-soft text-ocean-ink",
  B1: "bg-brand-soft text-brand-ink",
  B2: "bg-plum-soft text-plum-ink",
};

export default function GrammarView({ topicId }: { topicId?: string }) {
  const { state, go } = useApp();
  const [cat, setCat] = useState<"all" | GrammarCategory>("all");
  const [q, setQ] = useState("");

  const mastered = useMemo(
    () => GRAMMAR.filter((g) => (state.grammar[g.id] ?? 0) >= MASTERY).length,
    [state.grammar],
  );
  const list = useMemo(() => {
    const nq = q.trim().toLowerCase();
    return GRAMMAR.filter((g) => {
      if (cat !== "all" && g.category !== cat) return false;
      if (!nq) return true;
      return (
        g.title.includes(nq) ||
        g.titleEs.toLowerCase().includes(nq) ||
        g.summary.includes(nq)
      );
    });
  }, [cat, q]);

  if (topicId) return <TopicView topicId={topicId} />;

  return (
    <div>
      <PageHeader
        title="القواعد"
        subtitle="شرح مبسّط لكل قاعدة مع جداول وأمثلة واختبار قصير"
        icon={<span className="text-3xl">📐</span>}
      />

      <Card className="mb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="font-extrabold">
            أتقنت {mastered} من {GRAMMAR.length} موضوعاً
          </div>
          <span className="text-sm font-extrabold text-brand-ink">
            {Math.round((mastered / GRAMMAR.length) * 100)}%
          </span>
        </div>
        <Progress value={(mastered / GRAMMAR.length) * 100} className="mt-2" color="bg-brand" />
      </Card>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="ابحث عن قاعدة (مثلاً: por، الماضي، الصفات)..."
        className="w-full rounded-2xl border-2 border-sand bg-surface px-4 py-3 font-bold outline-none focus:border-brand"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip active={cat === "all"} onClick={() => setCat("all")}>
          الكل
        </Chip>
        {GRAMMAR_CATEGORIES.map((c) => (
          <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
            {c.icon} {c.title}
          </Chip>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {list.map((g) => {
          const best = state.grammar[g.id];
          const ok = (best ?? 0) >= MASTERY;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => go("grammar-topic", g.id)}
              className="card flex flex-col gap-2 p-4 text-start transition hover:-translate-y-0.5 hover:border-brand/40"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paper text-2xl">
                  {g.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold leading-tight">{g.title}</div>
                  <Es className="text-sm font-bold text-muted">{g.titleEs}</Es>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold",
                    LEVEL_TONE[g.level],
                  )}
                >
                  {g.level}
                </span>
              </div>
              <p className="text-sm text-muted">{g.summary}</p>
              <div className="mt-auto flex items-center gap-2 text-xs font-bold">
                {best === undefined ? (
                  <span className="text-muted">جديد · {g.quiz.length} أسئلة</span>
                ) : ok ? (
                  <span className="flex items-center gap-1 text-mint-ink">
                    <CheckCircle2 size={15} /> أتقنتها · {best}%
                  </span>
                ) : (
                  <span className="text-coral-ink">أفضل نتيجة {best}% · أعد المحاولة</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      {list.length === 0 ? (
        <Card className="mt-4 text-center text-muted">لا توجد نتائج. جرّب كلمة أخرى.</Card>
      ) : null}
    </div>
  );
}

function TopicView({ topicId }: { topicId: string }) {
  const { state, day, api, go, toast } = useApp();
  const topic = GRAMMAR_BY_ID[topicId];
  const [phase, setPhase] = useState<"read" | "quiz" | "done">("read");
  const [qi, setQi] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [xp, setXp] = useState(0);
  const [busy, setBusy] = useState(false);
  const started = useRef(0);

  if (!topic) return null;
  const best = state.grammar[topic.id];
  const q = topic.quiz[qi];

  const finish = async (finalCorrect: number) => {
    setBusy(true);
    const seconds = Math.round((Date.now() - started.current) / 1000);
    try {
      const res = await api<{ xpGained: number }>("/api/grammar", {
        topicId: topic.id,
        correct: finalCorrect,
        total: topic.quiz.length,
        day,
        seconds,
      });
      setXp(res.xpGained);
    } catch (e) {
      toast((e as Error).message, "err");
      setXp(0);
    } finally {
      setBusy(false);
      setPhase("done");
    }
  };

  const startQuiz = () => {
    started.current = Date.now();
    setQi(0);
    setChoice(null);
    setChecked(false);
    setCorrect(0);
    setPhase("quiz");
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
      <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go("grammar")}
            aria-label="رجوع"
            className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
          >
            <ArrowRight size={24} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold leading-tight">{topic.title}</div>
            <Es className="text-xs font-bold text-muted">{topic.titleEs}</Es>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold",
              LEVEL_TONE[topic.level],
            )}
          >
            {topic.level} · {GRAMMAR_LEVELS[topic.level]}
          </span>
        </div>

        {phase === "read" ? (
          <>
            <Card className="mt-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{topic.icon}</span>
                <p className="font-bold text-ink">{topic.summary}</p>
              </div>
            </Card>

            <Card className="mt-3 space-y-2">
              <RichText text={topic.body.join("\n")} />
            </Card>

            {topic.table ? (
              <Card className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[28rem] border-collapse text-sm">
                  <thead>
                    <tr>
                      {topic.table.headers.map((h, i) => (
                        <th
                          key={i}
                          className="border-b-2 border-sand px-3 py-2 text-start font-extrabold text-brand-ink"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {topic.table.rows.map((row, i) => (
                      <tr key={i} className="odd:bg-paper/60">
                        {row.map((cell, j) => (
                          <td
                            key={j}
                            dir="auto"
                            className={cn(
                              "border-b border-sand/60 px-3 py-2",
                              j === 0 ? "font-bold" : "font-es font-bold",
                            )}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ) : null}

            <section className="mt-4">
              <SectionTitle>أمثلة</SectionTitle>
              <div className="space-y-2">
                {topic.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 rounded-2xl border-2 border-sand bg-surface px-3 py-2.5"
                  >
                    <AudioBtn text={ex.es} size="sm" />
                    <div className="min-w-0">
                      <Es className="font-extrabold">{ex.es}</Es>
                      <div className="text-sm text-muted">{ex.ar}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {topic.mistakes?.length ? (
              <section className="mt-4">
                <SectionTitle>أخطاء شائعة</SectionTitle>
                <div className="space-y-2">
                  {topic.mistakes.map((m, i) => (
                    <Card key={i} className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-coral-soft px-2 py-0.5 text-xs font-extrabold text-coral-ink">
                          ✗ خطأ
                        </span>
                        <Es className="font-bold text-coral-ink line-through">{m.wrong}</Es>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-mint-soft px-2 py-0.5 text-xs font-extrabold text-mint-ink">
                          ✓ صواب
                        </span>
                        <Es className="font-extrabold text-mint-ink">{m.right}</Es>
                      </div>
                      <p className="text-sm text-muted">💡 {m.why}</p>
                    </Card>
                  ))}
                </div>
              </section>
            ) : null}

            {GRAMMAR_LESSONS[topic.id]?.length ? (
              <section className="mt-4">
                <SectionTitle>دروس مرتبطة في المسار</SectionTitle>
                <div className="flex flex-wrap gap-2">
                  {GRAMMAR_LESSONS[topic.id].map((id) => {
                    const l = LESSON_BY_ID[id];
                    return l ? (
                      <span
                        key={id}
                        className="rounded-full border-2 border-sand bg-surface px-3 py-1 text-sm font-bold"
                      >
                        {l.icon} {l.title}
                      </span>
                    ) : null;
                  })}
                </div>
              </section>
            ) : null}

            <div className="mt-6">
              {best !== undefined ? (
                <p className="mb-2 text-center text-sm font-bold text-muted">
                  أفضل نتيجة لك: {best}% {(best ?? 0) >= MASTERY ? "· أتقنتها ✓" : ""}
                </p>
              ) : null}
              <Btn size="lg" className="w-full" onClick={startQuiz}>
                اختبر نفسك ({topic.quiz.length} أسئلة)
              </Btn>
            </div>
          </>
        ) : null}

        {phase === "quiz" ? (
          <div className="mt-4">
            <Progress
              value={((qi + (checked ? 1 : 0)) / topic.quiz.length) * 100}
              className="h-3"
              color="bg-brand"
            />
            <div className="mt-2 text-center text-xs font-bold text-muted">
              سؤال {qi + 1} من {topic.quiz.length}
            </div>
            <Card className="mt-3">
              <div className="text-lg font-extrabold">{q.q}</div>
            </Card>
            <div className="mt-4 grid gap-2.5">
              {q.options.map((o, i) => {
                const isSel = choice === i;
                const cls = checked
                  ? i === q.answer
                    ? "border-mint-dark bg-mint text-white"
                    : isSel
                      ? "border-coral-dark bg-coral text-white"
                      : "border-sand bg-surface"
                  : isSel
                    ? "border-brand bg-brand-soft text-brand-ink"
                    : "border-sand bg-surface hover:bg-paper";
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (checked) return;
                      sfx("click");
                      setChoice(i);
                    }}
                    className={cn("btn3d justify-start rounded-2xl px-4 py-3 text-start", cls)}
                  >
                    <Es className="font-bold">{o}</Es>
                  </button>
                );
              })}
            </div>
            {checked ? (
              <>
                <Card
                  className={cn(
                    "mt-3",
                    choice === q.answer ? "border-mint bg-mint-soft" : "border-coral bg-coral-soft",
                  )}
                >
                  <div
                    className={cn(
                      "font-extrabold",
                      choice === q.answer ? "text-mint-ink" : "text-coral-ink",
                    )}
                  >
                    {choice === q.answer ? "صحيح! 🎉" : "ليست الإجابة الصحيحة"}
                  </div>
                  <p className="mt-1 text-sm font-bold">{q.explain}</p>
                </Card>
                <Btn
                  size="lg"
                  variant={choice === q.answer ? "mint" : "coral"}
                  className="mt-3 w-full"
                  disabled={busy}
                  onClick={() => {
                    if (qi + 1 >= topic.quiz.length) {
                      void finish(correct);
                      return;
                    }
                    setQi((n) => n + 1);
                    setChoice(null);
                    setChecked(false);
                  }}
                >
                  {busy ? "جارٍ الحفظ..." : qi + 1 >= topic.quiz.length ? "عرض النتيجة" : "متابعة"}
                </Btn>
              </>
            ) : (
              <Btn
                size="lg"
                className="mt-4 w-full"
                disabled={choice === null}
                onClick={() => {
                  const ok = choice === q.answer;
                  setChecked(true);
                  sfx(ok ? "correct" : "wrong");
                  if (ok) setCorrect((c) => c + 1);
                }}
              >
                تحقّق
              </Btn>
            )}
          </div>
        ) : null}

        {phase === "done" ? (
          <div className="mt-8 text-center">
            <Mascot
              mood={correct / topic.quiz.length >= 0.75 ? "cheer" : "idle"}
              size={140}
              className="mx-auto animate-floaty"
            />
            <h2 className="mt-2 text-2xl font-extrabold">
              {correct === topic.quiz.length
                ? "ممتاز! إجابات كاملة 🎉"
                : correct / topic.quiz.length >= 0.75
                  ? "أتقنت هذا الموضوع 👏"
                  : "محاولة جيدة — راجع الشرح وحاول مجدداً 💪"}
            </h2>
            <p className="mt-1 text-muted">
              {correct} من {topic.quiz.length} إجابات صحيحة · +{xp} XP
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Btn size="lg" className="flex-1" onClick={startQuiz}>
                إعادة الاختبار
              </Btn>
              <Btn size="lg" variant="white" className="flex-1" onClick={() => go("grammar")}>
                كل القواعد
              </Btn>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
