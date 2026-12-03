"use client";

import { useMemo, useState } from "react";
import { useApp, PageHeader } from "./AppShell";
import { ITEM_BY_KEY } from "@/lib/content";
import { boxLabel, type Rating } from "@/lib/srs";
import { sfx, speak } from "@/lib/audio";
import { shuffle } from "@/lib/exercises";
import { addDays } from "@/lib/dates";
import { AudioBtn, Btn, Card, EmptyState, Es, Progress, SectionTitle, cn } from "./ui";
import { Mascot } from "./Mascot";

type Quiz = { key: string; es: string; answer: string; options: string[] };

const MAX_CARDS = 30;

function buildQuiz(keys: string[]): Quiz[] {
  const all = Object.values(ITEM_BY_KEY);
  return shuffle(keys)
    .slice(0, 10)
    .map((key) => {
      const item = ITEM_BY_KEY[key];
      const sameUnit = all.filter(
        (x) => x.key !== key && x.unitIndex === item.unitIndex && x.ar !== item.ar,
      );
      const rest = all.filter((x) => x.key !== key && x.ar !== item.ar);
      const pool = [...shuffle(sameUnit), ...shuffle(rest)];
      const wrong: string[] = [];
      for (const c of pool) {
        if (!wrong.includes(c.ar)) wrong.push(c.ar);
        if (wrong.length === 3) break;
      }
      return { key, es: item.es, answer: item.ar, options: shuffle([item.ar, ...wrong]) };
    });
}

export default function ReviewView() {
  const { state, day, api, go, toast } = useApp();
  const [mode, setMode] = useState<"home" | "cards" | "quiz" | "done">("home");
  const [keys, setKeys] = useState<string[]>([]);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});
  const [quiz, setQuiz] = useState<Quiz[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [xp, setXp] = useState(0);
  const [busy, setBusy] = useState(false);

  const due = state.dueKeys;
  const boxes = useMemo(() => {
    const counts = [0, 0, 0, 0];
    for (const c of Object.values(state.cards)) {
      counts[c.box <= 0 ? 0 : c.box <= 2 ? 1 : c.box <= 4 ? 2 : 3] += 1;
    }
    return counts;
  }, [state.cards]);

  const nextDue = useMemo(() => {
    const future = Object.values(state.cards)
      .map((c) => c.next)
      .filter((d) => d > day)
      .sort();
    return future[0] ?? null;
  }, [state.cards, day]);

  const weak = useMemo(
    () =>
      Object.entries(state.cards)
        .filter(([k, c]) => c.box <= 1 && ITEM_BY_KEY[k])
        .sort((a, b) => a[1].box - b[1].box)
        .slice(0, 8),
    [state.cards],
  );

  const startCards = () => {
    const list = due.slice(0, MAX_CARDS);
    setKeys(list);
    setPos(0);
    setFlipped(false);
    setRatings({});
    setMode("cards");
    speak(ITEM_BY_KEY[list[0]].es);
  };

  const startQuiz = () => {
    setQuiz(buildQuiz(due));
    setPos(0);
    setChoice(null);
    setChecked(false);
    setRatings({});
    setMode("quiz");
  };

  const submit = async (results: Record<string, Rating>) => {
    setBusy(true);
    try {
      const res = await api<{ xpGained: number }>("/api/review", {
        day,
        results: Object.entries(results).map(([key, rating]) => ({ key, rating })),
      });
      setXp(res.xpGained);
    } catch (e) {
      toast((e as Error).message, "err");
      setXp(0);
    } finally {
      setBusy(false);
      setMode("done");
      sfx("complete");
    }
  };

  const rate = (r: Rating) => {
    const key = keys[pos];
    const next = { ...ratings, [key]: r };
    setRatings(next);
    sfx(r === 0 ? "wrong" : "correct");
    if (pos + 1 >= keys.length) {
      void submit(next);
      return;
    }
    const n = pos + 1;
    setPos(n);
    setFlipped(false);
    speak(ITEM_BY_KEY[keys[n]].es);
  };

  const answerQuiz = () => {
    const q = quiz[pos];
    const ok = choice !== null && q.options[choice] === q.answer;
    setChecked(true);
    sfx(ok ? "correct" : "wrong");
    setRatings((prev) => ({ ...prev, [q.key]: ok ? 1 : 0 }));
  };

  const nextQuiz = () => {
    if (pos + 1 >= quiz.length) {
      void submit(ratings);
      return;
    }
    setPos((p) => p + 1);
    setChoice(null);
    setChecked(false);
  };

  if (mode === "cards") {
    const item = ITEM_BY_KEY[keys[pos]];
    return (
      <div className="mx-auto max-w-lg">
        <Progress value={((pos + (flipped ? 0.5 : 0)) / keys.length) * 100} className="h-3" />
        <div className="mt-2 text-center text-xs font-bold text-muted">
          بطاقة {pos + 1} من {keys.length}
        </div>
        <button
          type="button"
          onClick={() => {
            sfx("flip");
            setFlipped((f) => !f);
          }}
          className="card mt-3 flex min-h-72 w-full flex-col items-center justify-center gap-3 p-6 text-center transition hover:border-brand/40"
        >
          <span className="rounded-full bg-brand-soft px-3 py-0.5 text-xs font-extrabold text-brand-ink">
            {boxLabel(state.cards[item.key]?.box ?? 0)}
          </span>
          <Es className="text-3xl font-extrabold">{item.es}</Es>
          <AudioBtn text={item.es} size="lg" />
          {flipped ? (
            <div className="animate-pop mt-2 border-t-2 border-sand pt-3">
              <div className="text-2xl font-extrabold text-brand-ink">{item.ar}</div>
              <div className="mt-1 text-xs font-bold text-muted">{item.lessonTitle}</div>
            </div>
          ) : (
            <div className="mt-2 text-sm font-bold text-muted">اضغط لإظهار المعنى</div>
          )}
        </button>
        {flipped ? (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <Btn variant="coral" size="lg" onClick={() => rate(0)}>
              صعب
            </Btn>
            <Btn variant="brand" size="lg" onClick={() => rate(1)}>
              جيد
            </Btn>
            <Btn variant="mint" size="lg" onClick={() => rate(2)}>
              سهل
            </Btn>
          </div>
        ) : (
          <Btn
            variant="white"
            size="lg"
            className="mt-4 w-full"
            onClick={() => {
              sfx("flip");
              setFlipped(true);
            }}
          >
            اعرض المعنى
          </Btn>
        )}
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setMode("home")}
            className="text-sm font-bold text-muted underline"
          >
            إنهاء المراجعة
          </button>
        </div>
      </div>
    );
  }

  if (mode === "quiz") {
    const q = quiz[pos];
    const ok = choice !== null && q.options[choice] === q.answer;
    return (
      <div className="mx-auto max-w-lg">
        <Progress value={((pos + (checked ? 1 : 0)) / quiz.length) * 100} className="h-3" />
        <div className="mt-2 text-center text-xs font-bold text-muted">
          سؤال {pos + 1} من {quiz.length}
        </div>
        <Card className="mt-3 text-center">
          <div className="text-sm font-bold text-muted">ما معنى هذه الجملة؟</div>
          <div className="mt-3 flex items-center justify-center gap-3">
            <AudioBtn text={q.es} />
            <Es className="text-2xl font-extrabold">{q.es}</Es>
          </div>
        </Card>
        <div className="mt-4 grid gap-2.5">
          {q.options.map((o, i) => {
            const selected = choice === i;
            const stateCls = checked
              ? o === q.answer
                ? "border-mint-dark bg-mint text-white"
                : selected
                  ? "border-coral-dark bg-coral text-white"
                  : "border-sand bg-surface"
              : selected
                ? "border-brand bg-brand-soft text-brand-ink"
                : "border-sand bg-surface hover:bg-paper";
            return (
              <button
                key={i}
                type="button"
                disabled={checked}
                onClick={() => {
                  sfx("click");
                  setChoice(i);
                }}
                className={cn("btn3d rounded-2xl px-4 py-3 text-start font-bold", stateCls)}
              >
                {o}
              </button>
            );
          })}
        </div>
        {checked ? (
          <Btn
            size="lg"
            variant={ok ? "mint" : "coral"}
            className="mt-4 w-full"
            disabled={busy}
            onClick={nextQuiz}
          >
            {busy ? "جارٍ الحفظ..." : pos + 1 >= quiz.length ? "إنهاء" : "متابعة"}
          </Btn>
        ) : (
          <Btn size="lg" className="mt-4 w-full" disabled={choice === null} onClick={answerQuiz}>
            تحقّق
          </Btn>
        )}
      </div>
    );
  }

  if (mode === "done") {
    return (
      <div className="mx-auto max-w-lg text-center">
        <Mascot mood="cheer" size={140} className="mx-auto animate-floaty" />
        <h2 className="mt-2 text-2xl font-extrabold">أحسنت! أنهيت المراجعة 🎉</h2>
        <p className="mt-1 text-muted">حصلت على +{xp} XP</p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Btn size="lg" className="flex-1" onClick={() => go("path")}>
            العودة إلى المسار
          </Btn>
          <Btn size="lg" variant="white" className="flex-1" onClick={() => setMode("home")}>
            ملخص المراجعة
          </Btn>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="المراجعة المتباعدة"
        subtitle="البطاقات تظهر في الوقت المناسب قبل أن تنساها"
        icon={<span className="text-3xl">🗂️</span>}
      />

      <Card>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "مستحقة الآن", value: due.length, tone: "text-coral-ink" },
            { label: "جديدة", value: boxes[0], tone: "text-muted" },
            { label: "قيد التعلّم", value: boxes[1], tone: "text-brand-ink" },
            { label: "مألوفة ومتقنة", value: boxes[2] + boxes[3], tone: "text-mint-ink" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-paper p-3 text-center">
              <div className={cn("text-2xl font-extrabold", s.tone)}>{s.value}</div>
              <div className="text-xs font-bold text-muted">{s.label}</div>
            </div>
          ))}
        </div>
        {due.length > 0 ? (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Btn size="lg" className="flex-1" onClick={startCards}>
              بطاقات ({Math.min(due.length, MAX_CARDS)})
            </Btn>
            <Btn size="lg" variant="soft" className="flex-1" onClick={startQuiz}>
              اختبار سريع
            </Btn>
          </div>
        ) : null}
      </Card>

      {due.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon="🎉"
            title="لا توجد بطاقات مستحقة الآن"
            desc={
              state.learnedCount === 0
                ? "أكمل أول درس لتُضاف بطاقاته هنا وتبدأ المراجعة."
                : nextDue === addDays(day, 1)
                  ? "أحسنت! أقرب مراجعة غداً. أكمل درساً جديداً أو اقرأ قصة."
                  : "أحسنت! كل بطاقاتك محدّثة. أكمل درساً جديداً لتضاف بطاقات أخرى."
            }
            action={
              <Btn onClick={() => go("path")}>إلى المسار</Btn>
            }
          />
        </div>
      ) : null}

      {weak.length > 0 ? (
        <section className="mt-6">
          <SectionTitle>كلمات تحتاج تركيزاً</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            {weak.map(([key, c]) => {
              const item = ITEM_BY_KEY[key];
              return (
                <div
                  key={key}
                  className="flex items-center gap-2 rounded-2xl border-2 border-sand bg-surface px-3 py-2"
                >
                  <AudioBtn text={item.es} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Es className="font-extrabold">{item.es}</Es>
                    <div className="text-sm text-muted">{item.ar}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-coral-soft px-2 py-0.5 text-[11px] font-extrabold text-coral-ink">
                    {boxLabel(c.box)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="mt-6">
        <SectionTitle>كيف تعمل؟</SectionTitle>
        <Card className="text-sm leading-relaxed text-muted">
          كل كلمة أو جملة تتعلّمها في الدروس تتحول إلى بطاقة. كلما أجبت عنها بشكل صحيح انتقلت إلى
          مستوى أبعد وزاد الفاصل الزمني قبل ظهورها مرة أخرى (من يوم إلى شهر). الكلمات التي تخطئ فيها
          تعود إليك سريعاً حتى تثبت.
        </Card>
      </section>
    </div>
  );
}

