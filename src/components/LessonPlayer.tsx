"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, Flame, Gem, Star, Trophy, X, Zap } from "lucide-react";
import { useApp } from "./AppShell";
import { DIALOGUES } from "@/lib/content/dialogues";
import {
  EXAM_PASS_MARK,
  LESSONS,
  LESSON_BY_ID,
  UNIT_BY_ID,
  UNIT_INDEX,
  UNIT_OF_LESSON,
  buildExamLesson,
  isUnitUnlocked,
} from "@/lib/content";
import {
  buildLesson,
  evaluate,
  expectedText,
  isAnswered,
  type Answer,
  type Exercise,
} from "@/lib/exercises";
import { isSpeechSupported, sfx, speak, stopSpeaking } from "@/lib/audio";
import { ACHIEVEMENT_BY_ID } from "@/lib/content/achievements";
import { Btn, Es, Modal, ModalHeader, Progress, cn } from "./ui";
import { ExerciseView } from "./exercises";
import { Mascot } from "./Mascot";

const PRAISE = ["أحسنت!", "ممتاز!", "رائع!", "إجابة صحيحة!", "يا سلام!"];

type Done = {
  xp: number;
  gems: number;
  accuracy: number;
  first: boolean;
  passed?: boolean;
  newAchievements: string[];
};

function explain(ex: Exercise): { es?: string; ar?: string } {
  switch (ex.kind) {
    case "type":
    case "bank":
      return { es: ex.answer, ar: ex.promptAr };
    case "listen":
      return { es: ex.answer, ar: ex.ar };
    case "fill":
    case "filltype":
      return { es: ex.audio, ar: ex.ar };
    case "speak":
      return { es: ex.target, ar: ex.ar };
    case "dialogue":
      return { es: ex.answer, ar: ex.arB };
    default:
      return { es: expectedText(ex) };
  }
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

async function boom(): Promise<void> {
  try {
    const m = await import("canvas-confetti");
    m.default({ particleCount: 100, spread: 75, origin: { y: 0.6 } });
  } catch {
    // ignore
  }
}

export default function LessonPlayer({
  lessonId,
  practice,
  exam = false,
}: {
  lessonId: string;
  practice: boolean;
  exam?: boolean;
}) {
  const { state, day, api, go, startLesson, toast } = useApp();
  const unit = exam ? UNIT_BY_ID[lessonId] : UNIT_OF_LESSON[lessonId];
  const [exercises] = useState<Exercise[]>(() => {
    if (!unit) return [];
    const speech = typeof window !== "undefined" && isSpeechSupported();
    const seed = Date.now() % 1_000_000;
    if (exam) {
      const { lesson, keys } = buildExamLesson(unit);
      return buildLesson(lesson, unit, { seed, speech, keys, extra: 6 });
    }
    return buildLesson(LESSON_BY_ID[lessonId], unit, {
      seed,
      speech,
      dialogue: DIALOGUES[lessonId],
    });
  });
  const [queue, setQueue] = useState<Exercise[]>(exercises);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState<Answer>({});
  const [checked, setChecked] = useState<{ ok: boolean } | null>(null);
  const [wrongKeys, setWrongKeys] = useState<string[]>([]);
  const [retried, setRetried] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [kinds, setKinds] = useState<Record<string, string>>({});
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [praise, setPraise] = useState(PRAISE[0]);
  const [done, setDone] = useState<Done | null>(null);
  const [saving, setSaving] = useState(false);
  const [quit, setQuit] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState<"learn" | "guided" | "practice">(practice || exam ? "practice" : "learn");
  const [guidedIndex, setGuidedIndex] = useState(0);
  const [guidedChoice, setGuidedChoice] = useState<number | null>(null);
  const [guidedChecked, setGuidedChecked] = useState(false);

  const ex = queue[idx];

  useEffect(() => {
    startedAt.current = Date.now();
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    if (
      ex &&
      (ex.kind === "type" || ex.kind === "filltype" || (ex.kind === "listen" && ex.mode === "type"))
    ) {
      inputRef.current?.focus();
    }
  }, [idx, ex]);

  const record = (e: Exercise, ok: boolean) => {
    const keys = e.kind === "match" ? e.itemKeys : [e.itemKey];
    setResults((prev) => {
      const next = { ...prev };
      for (const k of keys) next[k] = next[k] === false ? false : ok;
      return next;
    });
    setKinds((prev) => {
      const next = { ...prev };
      for (const k of keys) next[k] = e.kind;
      return next;
    });
  };

  const check = () => {
    if (checked || !isAnswered(ex, answer)) return;
    const ok = evaluate(ex, answer);
    setChecked({ ok });
    if (ok) setPraise(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    sfx(ok ? "correct" : "wrong");
    record(ex, ok);
    if (ok) {
      setCombo((c) => {
        const n = c + 1;
        setBestCombo((b) => Math.max(b, n));
        return n;
      });
    } else {
      setCombo(0);
      if (!retried[ex.key]) {
        setWrongKeys((w) => (w.includes(ex.key) ? w : [...w, ex.key]));
        setRetried((r) => ({ ...r, [ex.key]: true }));
        setQueue((q) => [...q, ex]);
      }
    }
  };

  const finish = async () => {
    setSaving(true);
    const n = exercises.length;
    const correct = n - wrongKeys.length;
    const accuracy = Math.round((correct / n) * 100);
    const secs = Math.round((Date.now() - startedAt.current) / 1000);
    setElapsed(secs);
    const payload = Object.entries(results).map(([key, ok]) => ({ key, ok, kind: kinds[key] }));
    let passed: boolean | undefined;
    try {
      if (exam) {
        const res = await api<{
          xpGained: number;
          passed: boolean;
          score: number;
          firstPass: boolean;
          newAchievements: string[];
        }>("/api/exam", {
          unitId: lessonId,
          correct,
          total: n,
          day,
          seconds: secs,
          results: payload,
        });
        setDone({
          xp: res.xpGained,
          gems: res.firstPass ? 10 : 0,
          accuracy: res.score,
          first: res.firstPass,
          passed: res.passed,
          newAchievements: res.newAchievements ?? [],
        });
        passed = res.passed;
      } else {
        const res = await api<{
          xpGained: number;
          gemsGained: number;
          first: boolean;
          accuracy: number;
          newAchievements: string[];
        }>("/api/lesson", {
          lessonId,
          correct,
          total: n,
          day,
          seconds: secs,
          results: payload,
        });
        setDone({
          xp: res.xpGained,
          gems: res.gemsGained,
          accuracy: res.accuracy,
          first: res.first,
          newAchievements: res.newAchievements ?? [],
        });
      }
    } catch (e) {
      toast((e as Error).message, "err");
      setDone({ xp: 0, gems: 0, accuracy, first: false, newAchievements: [] });
    } finally {
      setSaving(false);
      if (passed !== false) {
        sfx("complete");
        void boom();
      } else {
        sfx("wrong");
      }
    }
  };

  const next = () => {
    stopSpeaking();
    if (idx + 1 >= queue.length) {
      void finish();
      return;
    }
    setIdx((i) => i + 1);
    setAnswer({});
    setChecked(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || quit || !ex) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (checked) next();
        else if (isAnswered(ex, answer)) check();
        return;
      }
      const n = Number(e.key);
      if (!checked && n >= 1 && n <= 4) {
        const count =
          ex.kind === "fill" || ex.kind === "dialogue" || ex.kind === "choice"
            ? ex.options.length
            : ex.kind === "listen" && ex.mode === "choose"
              ? ex.options.length
              : 0;
        if (n <= count) {
          sfx("click");
          setAnswer({ ...answer, choice: n - 1 });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!unit || exercises.length === 0) return null;

  const label = exam ? "اختبار الوحدة" : practice ? "مراجعة" : "درس";
  const lesson = LESSON_BY_ID[lessonId];
  const title = exam ? unit.title : lesson.title;

  if (!exam && !practice && !done && phase === "learn" && lesson) {
    return (
      <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <div className="flex items-center justify-between">
            <button onClick={() => go("path")} className="rounded-full p-2 text-muted"><X size={24}/></button>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-ink">مرحلة التعلّم · قبل التدريب</span>
          </div>
          <div className="mt-5 rounded-3xl bg-[#183a32] p-6 text-white">
            <div className="text-sm font-bold text-emerald-200">{unit.title} · {unit.level}</div>
            <h1 className="mt-2 text-3xl font-black">{lesson.icon} {lesson.title}</h1>
            <p className="mt-3 text-sm leading-7 text-white/80">هنشرح الكلمات والقاعدة الأول، ونفهم الجمل في سياقها. مش مطلوب منك تحفظي أو تدخلي اختبار قبل ما تستوعبي الدرس.</p>
          </div>
          <section className="mt-6">
            <div className="mb-3"><div className="text-xs font-black tracking-widest text-brand">01 · VOCABULARY</div><h2 className="mt-1 text-xl font-black">الكلمات ومعانيها</h2></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {lesson.words.map(([es, ar, gender, note], i) => (
                <button type="button" key={es + i} onClick={() => speak(es, { rate: 0.82, force: true })} className="rounded-2xl border border-sand bg-surface p-3 text-start transition hover:border-brand">
                  <div className="flex items-center justify-between gap-1"><b className="text-brand-ink" dir="ltr">{es}</b><span className="text-xs text-brand">▶ اسمعي</span></div>
                  <div className="mt-1 text-sm">{ar}</div>{gender && <div className="mt-1 text-[10px] text-muted">{gender === "m" ? "اسم مذكر" : "اسم مؤنث"}</div>}{note && <div className="mt-1 text-xs text-muted">{note}</div>}
                </button>
              ))}
            </div>
          </section>
          <section className="mt-7">
            <div className="mb-3"><div className="text-xs font-black tracking-widest text-brand">02 · IN CONTEXT</div><h2 className="mt-1 text-xl font-black">إزاي نستخدم الكلمات؟</h2></div>
            <div className="space-y-2">{lesson.phrases.map(([es, ar], i) => <button type="button" key={es + i} onClick={() => speak(es, { rate: 0.78, force: true })} className="w-full rounded-2xl border border-sand bg-surface p-4 text-start transition hover:border-brand"><div className="flex items-center justify-between gap-3"><div className="text-lg font-extrabold text-brand-ink" dir="ltr">{es}</div><span className="shrink-0 text-xs font-bold text-brand">▶ اسمعي النطق</span></div><div className="mt-1 text-sm text-muted">{ar}</div></button>)}</div>
          </section>
          <section className="mt-7 rounded-3xl border border-brand/20 bg-brand-soft/40 p-5">
            <div className="text-xs font-black tracking-widest text-brand">03 · THE RULE</div>
            <h2 className="mt-1 text-xl font-black">{lesson.tip.title}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-8">{lesson.tip.body}</p>
            {lesson.tip.ex?.map(([es, ar], i) => <button type="button" key={es + i} onClick={() => speak(es, { rate: 0.78, force: true })} className="mt-3 block w-full rounded-xl bg-surface p-3 text-start"><b className="text-brand-ink" dir="ltr">{es}</b><p className="mt-1 text-xs text-muted">{ar}</p><span className="mt-2 block text-[11px] font-bold text-brand">اضغطي لسماع المثال</span></button>)}
          </section>
          <div className="mt-5 rounded-2xl border border-sand bg-surface p-4 text-sm leading-7">
            <b className="text-brand-ink">طريقة المذاكرة قبل ما تكملي</b>
            <ol className="mt-2 list-decimal space-y-1 ps-5 text-muted">
              <li>اسمعي كل كلمة مرتين وكرريها بصوتك.</li>
              <li>اقري الجملة الإسبانية وحاولي تفهميها قبل ما تبصي على الترجمة.</li>
              <li>اربطي المثال بالقاعدة، مش بالحفظ لوحده.</li>
            </ol>
          </div>
          <div className="sticky bottom-3 mt-7">
            <Btn size="lg" className="w-full shadow-xl" onClick={() => setPhase("guided")}>فهمت الشرح — طبّقي معايا</Btn>
          </div>
        </div>
      </div>
    );
  }

  if (!exam && !practice && !done && phase === "guided" && lesson) {
    const item = lesson.fills[guidedIndex];
    if (item) {
      const correct = guidedChoice === item.o.indexOf(item.a);
      return (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
          <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
            <div className="flex items-center justify-between">
              <button onClick={() => setPhase("learn")} className="rounded-full p-2 text-muted"><X size={22}/></button>
              <span className="text-xs font-black text-brand">تطبيق مع المدرّس · {guidedIndex + 1}/{lesson.fills.length}</span>
            </div>
            <div className="mt-5 rounded-3xl bg-[#183a32] p-6 text-white">
              <div className="text-sm font-bold text-emerald-200">نفكر فيها سوا</div>
              <h1 className="mt-2 text-2xl font-black">اختاري الكلمة اللي تكمل الجملة</h1>
              <p className="mt-2 text-sm leading-7 text-white/80">افتكري الشرح اللي فوق. اختاري، وبعدها هشرحلك ليه الإجابة صح أو نرجع نحاول مع بعض.</p>
            </div>
            <div className="mt-5 rounded-2xl border border-sand bg-surface p-5">
              <p className="text-sm text-muted">{item.ar}</p>
              <p className="mt-3 text-2xl font-black text-brand-ink" dir="ltr">{item.q}</p>
            </div>
            <div className="mt-4 grid gap-2">
              {item.o.map((option, index) => <button key={option} disabled={guidedChecked} onClick={() => setGuidedChoice(index)} className={cn("rounded-2xl border-2 p-4 text-start font-bold", guidedChoice === index ? "border-brand bg-brand-soft" : "border-sand bg-surface", guidedChecked && index === item.o.indexOf(item.a) ? "border-emerald-500 bg-emerald-50" : "")}><span className="me-3 text-muted">{String.fromCharCode(65 + index)}</span><span dir="ltr">{option}</span></button>)}
            </div>
            {guidedChecked && <div className={cn("mt-4 rounded-2xl p-4 text-sm leading-7", correct ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950")}><b>{correct ? "ممتاز، كده فهمتي 👏" : "قربنا! خلينا نفهم السبب"}</b><p className="mt-1">الإجابة الصحيحة: <strong dir="ltr">{item.a}</strong></p><p>{item.ar}</p><p className="mt-1">راجعي قاعدة «{lesson.tip.title}»: {lesson.tip.body}</p></div>}
            <div className="mt-5">
              {!guidedChecked ? <Btn size="lg" className="w-full" disabled={guidedChoice === null} onClick={() => setGuidedChecked(true)}>ورّيني النتيجة</Btn> : correct ? <Btn size="lg" className="w-full" onClick={() => { if (guidedIndex + 1 < lesson.fills.length) { setGuidedIndex((i) => i + 1); setGuidedChoice(null); setGuidedChecked(false); } else setPhase("practice"); }}>{guidedIndex + 1 < lesson.fills.length ? "المثال التالي" : "تمام، أنا جاهزة أتدرّب لوحدي"}</Btn> : <Btn size="lg" className="w-full" onClick={() => { setGuidedChoice(null); setGuidedChecked(false); }}>أعيد المحاولة</Btn>}
            </div>
          </div>
        </div>
      );
    }
    setPhase("practice");
  }

  if (done) {
    const i = LESSONS.findIndex((l) => l.id === lessonId);
    const candidate = LESSONS[i + 1];
    const nextLesson =
      !exam &&
      candidate &&
      isUnitUnlocked(
        UNIT_INDEX[UNIT_OF_LESSON[candidate.id].id],
        state.lessons,
        state.profile.placementLevel,
      )
        ? candidate
        : null;
    const failed = exam && done.passed === false;
    const stats = [
      { icon: <Zap size={20} />, label: "نقاط", value: `+${done.xp}`, tone: "bg-brand-soft text-brand-ink" },
      { icon: <Star size={20} />, label: "الدقة", value: `${done.accuracy}%`, tone: "bg-mint-soft text-mint-ink" },
      { icon: <Gem size={20} />, label: "جواهر", value: `+${done.gems}`, tone: "bg-ocean-soft text-ocean-ink" },
      { icon: <Clock size={20} />, label: "الوقت", value: fmtTime(elapsed), tone: "bg-sun-soft text-sun-ink" },
    ];
    return (
      <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
        <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center p-5 text-center">
          <Mascot mood={failed ? "sad" : "cheer"} size={150} className="animate-floaty" />
          <h1 className="mt-2 text-3xl font-extrabold">
            {exam
              ? failed
                ? "لم تجتز الاختبار بعد"
                : "نجحت في اختبار الوحدة! 🏆"
              : done.accuracy >= 100
                ? "ممتاز! درجة كاملة 🎉"
                : done.accuracy >= 70
                  ? "أحسنت! 👏"
                  : "محاولة جيدة! 💪"}
          </h1>
          <p className="mt-1 text-muted">
            {exam
              ? failed
                ? `تحتاج ${EXAM_PASS_MARK}% للنجاح. راجع دروس الوحدة ثم أعد المحاولة.`
                : `أتممت وحدة «${unit.title}» · أفضل سلسلة إجابات ×${bestCombo}`
              : `${title} · ${label} · أفضل سلسلة إجابات ×${bestCombo}`}
          </p>
          <div className="mt-5 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className={cn("rounded-2xl border-b-4 border-black/10 p-3", s.tone)}>
                <div className="mx-auto flex w-fit items-center gap-1 text-xs font-bold opacity-80">
                  {s.icon}
                  {s.label}
                </div>
                <div className="mt-1 text-2xl font-extrabold">{s.value}</div>
              </div>
            ))}
          </div>
          {done.newAchievements.length > 0 ? (
            <div className="mt-4 w-full rounded-2xl border-2 border-sun-dark bg-sun-soft p-3">
              <div className="text-sm font-extrabold text-sun-ink">إنجازات جديدة 🏅</div>
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                {done.newAchievements.map((id) => {
                  const a = ACHIEVEMENT_BY_ID[id];
                  return a ? (
                    <span key={id} className="rounded-full bg-surface px-3 py-1 text-sm font-bold">
                      {a.icon} {a.title}
                    </span>
                  ) : null;
                })}
              </div>
            </div>
          ) : null}
          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
            {nextLesson ? (
              <Btn size="lg" className="flex-1" onClick={() => startLesson(nextLesson.id)}>
                الدرس التالي
              </Btn>
            ) : null}
            {exam ? (
              <Btn
                size="lg"
                variant={failed ? "brand" : "white"}
                className="flex-1"
                onClick={() => startLesson(unit.id, false, true)}
              >
                <Trophy size={20} /> إعادة الاختبار
              </Btn>
            ) : null}
            <Btn
              size="lg"
              variant={nextLesson || exam ? "white" : "brand"}
              className="flex-1"
              onClick={() => go("path")}
            >
              العودة إلى المسار
            </Btn>
          </div>
        </div>
      </div>
    );
  }

  const info = checked && !checked.ok ? explain(ex) : null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-paper">
      <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-3 pt-3 sm:px-5 sm:pt-5">
        <button
          type="button"
          onClick={() => setQuit(true)}
          aria-label="خروج"
          className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
        >
          <X size={26} />
        </button>
        <Progress value={(idx / queue.length) * 100} className="h-4 flex-1" />
        {combo >= 3 ? (
          <span className="animate-pop flex items-center gap-1 rounded-full bg-tango-soft px-2.5 py-1 text-sm font-extrabold text-tango-ink">
            <Flame size={16} /> ×{combo}
          </span>
        ) : null}
      </div>

      <div key={ex.key} className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-6">
        <div className="mb-3 text-xs font-bold text-muted">
          {label} · {title} · {idx + 1}/{queue.length}
        </div>
        <ExerciseView
          ex={ex}
          answer={answer}
          setAnswer={setAnswer}
          checked={!!checked}
          ok={checked ? checked.ok : null}
          inputRef={inputRef}
        />
      </div>

      <div
        className={cn(
          "border-t-2",
          checked
            ? checked.ok
              ? "border-mint bg-mint-soft"
              : "border-coral bg-coral-soft"
            : "border-sand bg-surface",
        )}
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:px-5 sm:py-4">
          {checked ? (
            <>
              <Mascot
                mood={checked.ok ? "happy" : "sad"}
                size={64}
                className="hidden shrink-0 sm:block"
              />
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    "text-lg font-extrabold",
                    checked.ok ? "text-mint-ink" : "text-coral-ink",
                  )}
                >
                  {checked.ok ? praise : "الإجابة الصحيحة:"}
                </div>
                {info ? (
                  <div className="text-sm font-bold">
                    {info.es ? <Es className="font-extrabold">{info.es}</Es> : null}
                    {info.ar ? <span className="ms-2 text-muted">{info.ar}</span> : null}
                  </div>
                ) : null}
              </div>
              <Btn
                size="lg"
                variant={checked.ok ? "mint" : "coral"}
                onClick={next}
                disabled={saving}
                className="w-full sm:w-auto sm:min-w-36"
              >
                {saving ? "جارٍ الحفظ..." : idx + 1 >= queue.length ? "إنهاء" : "متابعة"}
              </Btn>
            </>
          ) : (
            <Btn size="lg" className="w-full" disabled={!isAnswered(ex, answer)} onClick={check}>
              تحقّق
            </Btn>
          )}
        </div>
      </div>

      <Modal open={quit} onClose={() => setQuit(false)}>
        <ModalHeader title={exam ? "الخروج من الاختبار؟" : "الخروج من الدرس؟"} onClose={() => setQuit(false)} />
        <p className="text-sm text-muted">سيتم فقدان تقدّمك في هذه الجلسة إذا خرجت الآن.</p>
        <div className="mt-4 flex gap-2">
          <Btn variant="white" className="flex-1" onClick={() => setQuit(false)}>
            البقاء
          </Btn>
          <Btn
            variant="coral"
            className="flex-1"
            onClick={() => {
              stopSpeaking();
              go("path");
            }}
          >
            خروج
          </Btn>
        </div>
      </Modal>
    </div>
  );
}
