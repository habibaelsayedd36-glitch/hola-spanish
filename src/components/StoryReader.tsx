"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Languages, Play, Square } from "lucide-react";
import { useApp } from "./AppShell";
import { STORY_BY_ID } from "@/lib/content/stories";
import { sfx, speak, stopSpeaking } from "@/lib/audio";
import { AudioBtn, Btn, Card, Es, Progress, cn } from "./ui";
import { Mascot } from "./Mascot";

function clean(w: string): string {
  return w.toLowerCase().replace(/[¿?¡!.,;:«»"“”()]/g, "");
}

export default function StoryReader({ storyId }: { storyId: string }) {
  const { day, api, go, toast } = useApp();
  const story = STORY_BY_ID[storyId];
  const [showAll, setShowAll] = useState(false);
  const [openLines, setOpenLines] = useState<Record<number, boolean>>({});
  const [activeWord, setActiveWord] = useState<{ line: number; word: string } | null>(null);
  const [reading, setReading] = useState(false);
  const [phase, setPhase] = useState<"read" | "quiz" | "done">("read");
  const [qi, setQi] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [xp, setXp] = useState(0);
  const [busy, setBusy] = useState(false);
  const stopRef = useRef(false);

  useEffect(() => {
    return () => {
      stopRef.current = true;
      stopSpeaking();
    };
  }, []);

  if (!story) return null;

  const playAll = () => {
    if (reading) {
      stopRef.current = true;
      stopSpeaking();
      setReading(false);
      return;
    }
    stopRef.current = false;
    setReading(true);
    let i = 0;
    const nextLine = () => {
      if (stopRef.current || i >= story.lines.length) {
        setReading(false);
        return;
      }
      speak(story.lines[i].es, {
        force: true,
        onEnd: () => {
          i += 1;
          setTimeout(nextLine, 280);
        },
      });
    };
    nextLine();
  };

  const finish = async (finalScore: number) => {
    setBusy(true);
    try {
      const res = await api<{ xpGained: number }>("/api/story", {
        day,
        storyId,
        score: finalScore,
        total: story.questions.length,
      });
      setXp(res.xpGained);
    } catch (e) {
      toast((e as Error).message, "err");
      setXp(0);
    } finally {
      setBusy(false);
      setPhase("done");
      sfx("complete");
    }
  };

  const q = story.questions[qi];

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
      <div className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-5 sm:py-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go("stories")}
            aria-label="رجوع"
            className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
          >
            <ArrowRight size={24} />
          </button>
          <div className="min-w-0 flex-1">
            <Es className="text-lg font-extrabold leading-tight">{story.title}</Es>
            <div className="text-xs font-bold text-muted">
              {story.titleAr} · {story.level}
            </div>
          </div>
        </div>

        {phase === "read" ? (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn variant={reading ? "coral" : "ocean"} size="sm" onClick={playAll}>
                {reading ? <Square size={16} /> : <Play size={16} />}
                {reading ? "إيقاف" : "اقرأ لي"}
              </Btn>
              <Btn variant="white" size="sm" onClick={() => setShowAll((s) => !s)}>
                <Languages size={16} />
                {showAll ? "إخفاء الترجمة" : "إظهار الترجمة"}
              </Btn>
            </div>

            <div className="mt-4 space-y-2.5">
              {story.lines.map((line, li) => {
                const show = showAll || openLines[li];
                return (
                  <div key={li} className="rounded-2xl border-2 border-sand bg-surface p-3.5">
                    {line.speaker ? (
                      <div className="mb-1 text-xs font-extrabold text-brand-ink">
                        <Es>{line.speaker}</Es>
                      </div>
                    ) : null}
                    <div className="flex items-start gap-2">
                      <AudioBtn text={line.es} size="sm" className="mt-1" />
                      <Es className="flex-1 text-lg font-bold leading-relaxed sm:text-xl">
                        {line.es.split(" ").map((w, wi) => {
                          const on = activeWord?.line === li && activeWord.word === w;
                          return (
                            <button
                              key={wi}
                              type="button"
                              onClick={() =>
                                setActiveWord(on ? null : { line: li, word: w })
                              }
                              className={cn(
                                "mx-0.5 inline rounded px-0.5 transition hover:bg-brand-soft",
                                on && "bg-brand text-white",
                              )}
                            >
                              {w}
                            </button>
                          );
                        })}
                      </Es>
                    </div>
                    {activeWord?.line === li ? (
                      <div className="animate-pop mt-2 inline-flex items-center gap-2 rounded-xl border-2 border-brand/30 bg-brand-soft px-3 py-1.5 text-sm font-bold">
                        <Es className="font-extrabold text-brand-ink">{clean(activeWord.word)}</Es>
                        <span>{story.gloss[clean(activeWord.word)] ?? "لا توجد ترجمة لهذه الكلمة"}</span>
                      </div>
                    ) : null}
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => setOpenLines((o) => ({ ...o, [li]: !o[li] }))}
                        className="text-xs font-bold text-muted underline hover:text-ink"
                      >
                        {show ? "إخفاء الترجمة" : "ترجمة الجملة"}
                      </button>
                      {show ? <div className="mt-1 text-sm text-muted">{line.ar}</div> : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <Btn
              size="lg"
              className="mt-5 w-full"
              onClick={() => {
                stopRef.current = true;
                stopSpeaking();
                setReading(false);
                setPhase("quiz");
              }}
            >
              اختبر فهمك ({story.questions.length} أسئلة)
            </Btn>
          </>
        ) : null}

        {phase === "quiz" ? (
          <div className="mt-4">
            <Progress value={((qi + (checked ? 1 : 0)) / story.questions.length) * 100} className="h-3" />
            <div className="mt-2 text-center text-xs font-bold text-muted">
              سؤال {qi + 1} من {story.questions.length}
            </div>
            <Card className="mt-3">
              <Es className="text-xl font-extrabold">{q.q}</Es>
              <div className="mt-1 text-sm text-muted">{q.qAr}</div>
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
                    disabled={checked}
                    onClick={() => {
                      sfx("click");
                      setChoice(i);
                      speak(o);
                    }}
                    className={cn("btn3d justify-start rounded-2xl px-4 py-3 text-start", cls)}
                  >
                    <Es className="font-bold">{o}</Es>
                  </button>
                );
              })}
            </div>
            {checked ? (
              <Btn
                size="lg"
                variant={choice === q.answer ? "mint" : "coral"}
                className="mt-4 w-full"
                disabled={busy}
                onClick={() => {
                  if (qi + 1 >= story.questions.length) {
                    void finish(score);
                    return;
                  }
                  setQi((n) => n + 1);
                  setChoice(null);
                  setChecked(false);
                }}
              >
                {busy ? "جارٍ الحفظ..." : qi + 1 >= story.questions.length ? "إنهاء" : "متابعة"}
              </Btn>
            ) : (
              <Btn
                size="lg"
                className="mt-4 w-full"
                disabled={choice === null}
                onClick={() => {
                  const ok = choice === q.answer;
                  setChecked(true);
                  sfx(ok ? "correct" : "wrong");
                  if (ok) setScore((s) => s + 1);
                }}
              >
                تحقّق
              </Btn>
            )}
          </div>
        ) : null}

        {phase === "done" ? (
          <div className="mt-8 text-center">
            <Mascot mood="cheer" size={140} className="mx-auto animate-floaty" />
            <h2 className="mt-2 text-2xl font-extrabold">أنهيت القصة 🎉</h2>
            <p className="mt-1 text-muted">
              أجبت {score} من {story.questions.length} بشكل صحيح · +{xp} XP
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Btn size="lg" className="flex-1" onClick={() => go("stories")}>
                قصص أخرى
              </Btn>
              <Btn size="lg" variant="white" className="flex-1" onClick={() => go("path")}>
                إلى المسار
              </Btn>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
