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
import { isSpeechSupported, sfx, speak, speakInLanguage, stopSpeaking } from "@/lib/audio";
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

function explainMistake(ex: Exercise, answer: Answer): { wrong: string; correct: string; reason: string } {
  if (ex.kind === "choice" || ex.kind === "dialogue") {
    const selected = ex.options[answer.choice ?? -1]?.text ?? "الاختيار اللي حددتيه";
    const correct = ex.kind === "choice"
      ? ex.options.find((option) => option.correct)?.text ?? expectedText(ex)
      : ex.answer;
    return {
      wrong: selected,
      correct,
      reason: ex.kind === "choice" && ex.dir === "es2ar"
        ? "السؤال كان عن معنى الجملة الإسبانية. ركزي في معنى الكلمات وترتيبها قبل اختيار الترجمة."
        : "قارني الاختيار بالمعنى المطلوب؛ الإجابة الصحيحة هي الجملة التي تنقل نفس المعنى بشكل طبيعي بالإسبانية.",
    };
  }
  if (ex.kind === "fill") {
    return {
      wrong: ex.options[answer.choice ?? -1] ?? "الكلمة المختارة",
      correct: ex.answer,
      reason: `الكلمة الصحيحة تكمل الجملة من ناحية المعنى والقواعد: ${ex.before}___${ex.after}`,
    };
  }
  if (ex.kind === "filltype") {
    return {
      wrong: answer.text?.trim() || "إجابة غير مكتملة",
      correct: ex.answer,
      reason: "المطلوب كتابة الكلمة التي تكمل الجملة، مع مراعاة تصريف الفعل ومكان الكلمة.",
    };
  }
  if (ex.kind === "type") {
    return {
      wrong: answer.text?.trim() || "إجابة غير مكتملة",
      correct: ex.answer,
      reason: `ترجمي المعنى التالي مع الحفاظ على ترتيب الكلمات: ${ex.promptAr}`,
    };
  }
  if (ex.kind === "bank") {
    return {
      wrong: (answer.bank ?? []).map((index) => ex.tokens[index]).filter(Boolean).join(" ") || "ترتيب غير مكتمل",
      correct: ex.answer,
      reason: "الكلمات نفسها مهمة، لكن ترتيبها هو اللي بيكوّن جملة إسبانية صحيحة.",
    };
  }
  if (ex.kind === "listen") {
    const wrong = ex.mode === "choose"
      ? ex.options[answer.choice ?? -1] ?? "الاختيار اللي حددتيه"
      : answer.text?.trim() || "إجابة غير مكتملة";
    return {
      wrong,
      correct: ex.answer,
      reason: `اسمعي الجملة مرة تانية واربطي الصوت بالمعنى: ${ex.ar}`,
    };
  }
  if (ex.kind === "speak") {
    return {
      wrong: answer.speak?.heard || "النطق اللي اتسجل",
      correct: ex.target,
      reason: "قارني نطقك بالجملة الأصلية، وجرّبي تقسيمها لمقاطع قصيرة ثم قوليها كاملة.",
    };
  }
  return {
    wrong: "فيه زوج كلمات مش متطابق",
    correct: expectedText(ex),
    reason: "راجعي معنى كل كلمة ووَصّليها بالترجمة المطابقة لها.",
  };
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
  const [learnIndex, setLearnIndex] = useState(0);
  const [guidedChoice, setGuidedChoice] = useState<number | null>(null);
  const [guidedChecked, setGuidedChecked] = useState(false);
  const [guidedIntroduced, setGuidedIntroduced] = useState(false);
  const [loloSpeaking, setLoloSpeaking] = useState(false);

  const playLolo = (arabicText: string, spanishText?: string) => {
    stopSpeaking();
    setLoloSpeaking(true);
    const started = speakInLanguage(arabicText, "ar-EG", () => {
      if (spanishText) {
        speakInLanguage(spanishText, "es-ES", () => setLoloSpeaking(false), () => setLoloSpeaking(true));
      } else setLoloSpeaking(false);
    }, () => setLoloSpeaking(true));
    if (!started) setLoloSpeaking(false);
  };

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
    if (!ok) {
      const feedback = explainMistake(ex, answer);
      playLolo(
        `ولا يهمك، دي محاولة ونتعلم منها سوا. الإجابة الصح هي: ${feedback.correct}. ${feedback.reason}`,
        feedback.correct,
      );
    }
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
    const learnSteps = [
      ...lesson.words.slice(0, 4).map(([es, ar, gender, note]) => ({
        kind: "كلمة جديدة",
        title: es,
        spanish: es,
        arabic: ar,
        detail: [gender === "m" ? "اسم مذكر" : gender === "f" ? "اسم مؤنث" : "", note ?? ""].filter(Boolean).join(" · "),
      })),
      ...lesson.phrases.slice(0, 2).map(([es, ar]) => ({
        kind: "جملة في موقف",
        title: "خلينا نستخدمها",
        spanish: es,
        arabic: ar,
        detail: "اسمعيها، وبعدها كرريها بصوتك مرة أو مرتين.",
      })),
      {
        kind: "قاعدة واحدة",
        title: lesson.tip.title,
        spanish: "",
        arabic: lesson.tip.body,
        detail: "هنفهم قاعدة واحدة بس، بمثال بسيط، وبعدها نجرّبها سوا.",
      },
      ...(lesson.tip.ex ?? []).map(([es, ar]) => ({
        kind: "مثال على القاعدة",
        title: "شوفي القاعدة وهي شغالة",
        spanish: es,
        arabic: ar,
        detail: "اضغطي لسماع المثال",
      })),
    ];
    const step = learnSteps[learnIndex];
    const teacherNarration = step?.spanish
      ? `بصي يا ستي، التعبير ده معناه ${step.arabic}. بالإسباني بنقوله: ${step.spanish}. اسمعي النطق معايا على مهلك، وبعدها قوليها ورايا.`
      : `يلا ناخد القاعدة دي براحة. ${step?.arabic ?? ""} مش محتاجة تحفظيها دلوقتي؛ المهم تفهميها، وهنجربها سوا بمثال.`;

    if (!step) {
      setLearnIndex(0);
    } else {
      return (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
          <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-5 sm:px-6">
            <div className="flex items-center justify-between">
              <button onClick={() => go("path")} className="rounded-full p-2 text-muted"><X size={24}/></button>
              <span className="text-xs font-bold text-brand">خطوة {learnIndex + 1} من {learnSteps.length}</span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-sand">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((learnIndex + 1) / learnSteps.length) * 100}%` }} />
            </div>
            <div className="mt-5 flex items-center gap-4 rounded-3xl border border-brand/15 bg-[#fffaf0] p-4 shadow-sm">
              <div className={cn("relative h-28 w-28 shrink-0 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#e9f8e8] to-[#cdebd0] p-1.5 shadow-[0_12px_28px_rgba(31,92,59,.16)] ring-1 ring-[#8fc99b]/50", loloSpeaking ? "animate-lolo-talk" : "animate-floaty")}><img src="/teacher-enrique.svg" alt="لولو، رفيق تعلم الإسبانية" className="h-full w-full object-contain" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><div className="font-black text-brand-ink">لولو</div><span className="rounded-full bg-[#e4f4e6] px-2.5 py-1 text-[11px] font-extrabold text-[#267348]">رفيقك الذكي</span></div>
                <p className="mt-1 text-sm leading-6 text-muted">أنا هشرحلك بصوتي. اسمعي الأول، وبعدها كرري الإسباني بصوتك.</p>
                <button type="button" onClick={() => playLolo(teacherNarration, step?.spanish || undefined)} className="mt-2 rounded-full bg-brand px-4 py-2 text-sm font-bold text-white">▶ اسمعي الشرح</button>
              </div>
            </div>
            <div className="mt-6 rounded-3xl bg-[#183a32] p-5 text-white">
              <div className="text-xs font-bold text-emerald-200">{unit.title} · {step.kind}</div>
              <h1 className="mt-2 text-2xl font-black">{lesson.icon} {step.title}</h1>
              <p className="mt-2 text-sm leading-7 text-white/80">خطوة صغيرة كل مرة. مش مطلوب تحفظي كل حاجة دلوقتي.</p>
            </div>
            <div className="mt-5 flex flex-1 flex-col justify-center rounded-3xl border border-sand bg-surface p-6 text-center shadow-sm">
              {step.spanish ? (
                <>
                  <div className="text-3xl font-black text-brand-ink" dir="ltr">{step.spanish}</div>
                  <button type="button" onClick={() => speak(step.spanish, { rate: 0.78, force: true })} className="mx-auto mt-4 rounded-full bg-brand-soft px-5 py-3 text-sm font-bold text-brand-ink">▶ اسمعي النطق</button>
                </>
              ) : null}
              <p className="mt-5 whitespace-pre-line text-lg leading-9">{step.arabic}</p>{step.spanish ? <p className="mt-4 text-sm font-bold text-brand">دورك: كرري الجملة الإسباني بصوت مسموع مرتين 👄</p> : null}
              {step.detail ? <p className="mt-3 text-sm text-muted">{step.detail}</p> : null}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Btn variant="white" disabled={learnIndex === 0} onClick={() => setLearnIndex((i) => Math.max(0, i - 1))}>السابق</Btn>
              <Btn onClick={() => {
                if (learnIndex + 1 < learnSteps.length) setLearnIndex((i) => i + 1);
                else setPhase("guided");
              }}>{learnIndex + 1 < learnSteps.length ? "كررت وفهمت، التالي" : "يلا نطبّق اللي اتعلمناه"}</Btn>
            </div>
          </div>
        </div>
      );
    }
  }

  if (!exam && !practice && !done && phase === "guided" && lesson) {
    const item = lesson.fills[guidedIndex];
    if (item) {
      const correct = guidedChoice === item.o.indexOf(item.a);
      if (!guidedIntroduced) {
        return (
          <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
            <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-6 sm:px-6">
              <div className="flex items-center justify-between">
                <button onClick={() => setPhase("learn")} className="rounded-full p-2 text-muted"><X size={22}/></button>
                <span className="text-xs font-black text-brand">لولو هيعلّمك الأول</span>
              </div>
              <div className="mt-8 rounded-3xl bg-[#183a32] p-6 text-white">
                <div className="flex items-center gap-3">
                  <div className="h-20 w-20 shrink-0 rounded-[1.5rem] bg-gradient-to-br from-[#e9f8e8] to-[#cdebd0] p-1 shadow-lg"><img src="/teacher-enrique.svg" alt="لولو، رفيق تعلم الإسبانية" className="h-full w-full object-contain" /></div>
                  <div><div className="font-black text-emerald-200">لولو</div><div className="text-sm text-white/75">هنسمعها ونفهمها ونكررها سوا الأول</div></div>
                </div>
                <p className="mt-5 text-lg leading-8">خلينا نتعلم الجملة كاملة الأول. اسمعيها وركزي في الفعل:</p>
                <p className="mt-3 text-3xl font-black" dir="ltr">{item.q.replace(/_{2,}/g, item.a)}</p>
                <p className="mt-2 text-white/85">{item.ar}</p><p className="mt-3 rounded-2xl bg-white/10 p-3 text-sm leading-7 text-white">لما نقول Nosotros (إحنا)، بنستخدم تصريف الفعل المناسب لـ "إحنا". {lesson.tip.body}</p><p className="mt-3 text-sm font-bold text-emerald-200">🎧 اسمعي الجملة كاملة، وكرريها بصوتك مرتين قبل ما ننتقل للتدريب.</p>
                <button type="button" onClick={() => playLolo(`الجملة هي: ${item.a}. ${item.ar}`, item.a)} className="mt-4 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#183a32] shadow-sm">▶ اسمعي الجملة والشرح</button>
              </div>
              <div className="mt-auto pt-5"><Btn size="lg" className="w-full" onClick={() => setGuidedIntroduced(true)}>فهمت، اختبرني في اللي اتعلمته</Btn></div>
            </div>
          </div>
        );
      }
      return (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
          <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
            <div className="flex items-center justify-between">
              <button onClick={() => setPhase("learn")} className="rounded-full p-2 text-muted"><X size={22}/></button>
              <span className="text-xs font-black text-brand">تحدي مع لولو · {guidedIndex + 1}/{lesson.fills.length}</span>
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
              {!guidedChecked ? <Btn size="lg" className="w-full" disabled={guidedChoice === null} onClick={() => {
                setGuidedChecked(true);
                if (guidedChoice === item.o.indexOf(item.a)) playLolo("ممتاز! اختيارك صحيح. نسمع الكلمة مرة كمان.", item.a);
                else playLolo(`ولا يهمك خالص، الغلطة دي عادي. الصح هنا ${item.a}، ومعناها ${item.ar}. اسمعيها مني ونجرب تاني سوا.`, item.a);
              }}>ورّيني النتيجة</Btn> : correct ? <Btn size="lg" className="w-full" onClick={() => { if (guidedIndex + 1 < lesson.fills.length) { setGuidedIndex((i) => i + 1); setGuidedChoice(null); setGuidedChecked(false); setGuidedIntroduced(false); } else setPhase("practice"); }}>{guidedIndex + 1 < lesson.fills.length ? "المثال التالي" : "تمام، أنا جاهزة أتدرّب لوحدي"}</Btn> : <Btn size="lg" className="w-full" onClick={() => { setGuidedChoice(null); setGuidedChecked(false); }}>أعيد المحاولة</Btn>}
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
  const correction = checked && !checked.ok ? explainMistake(ex, answer) : null;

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
                {correction ? (
                  <div className="mt-2 space-y-1 rounded-xl bg-white/75 p-3 text-sm leading-6 text-ink">
                    <p><strong className="text-coral-ink">موضع الغلط:</strong> <span dir="auto">{correction.wrong}</span></p>
                    <p><strong className="text-mint-ink">الصحيح:</strong> <span dir="auto">{correction.correct}</span></p>
                    <p className="text-muted">{correction.reason}</p>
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
