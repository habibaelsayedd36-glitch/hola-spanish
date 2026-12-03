"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Headphones,
  Languages,
  Mic,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useApp } from "./AppShell";
import { CHARACTER_BY_ID } from "@/lib/content/characters";
import {
  emptyMemory,
  opening,
  respond,
  shadowLines,
  type Memory,
} from "@/lib/chat-engine";
import { isSpeechSupported, listenOnce, sfx, speak, stopSpeaking } from "@/lib/audio";
import { similarity } from "@/lib/normalize";
import { AudioBtn, Btn, Card, Es, Progress, cn } from "./ui";
import { Mascot } from "./Mascot";
import { Stars } from "./CharactersView";

type Msg = {
  from: "char" | "me";
  es: string;
  ar?: string;
  correction?: { corrected: string; note: string } | null;
};

type Summary = {
  xp: number;
  stars: number;
  turns: number;
  words: number;
  corrections: number;
  pron: number | null;
};

export default function CharacterChat({
  characterId,
  sceneId,
}: {
  characterId: string;
  sceneId?: string;
}) {
  const { state, day, api, go, toast } = useApp();
  const char = CHARACTER_BY_ID[characterId];
  const scene = char && sceneId ? char.scenes.find((x) => x.id === sceneId) : undefined;
  const [msgs, setMsgs] = useState<Msg[]>(() =>
    char ? opening(char, scene).map((m) => ({ from: "char", es: m.es, ar: m.ar })) : [],
  );
  const [memory, setMemory] = useState<Memory>(emptyMemory);
  const [goalIndex, setGoalIndex] = useState(0);
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>(() =>
    scene ? scene.goals[0].suggest : ["Muy bien, gracias.", "Me gusta viajar.", "¿Qué te gusta hacer?"],
  );
  const [showAr, setShowAr] = useState(true);
  const [voice, setVoice] = useState(true);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"chat" | "shadow">("chat");
  const [summary, setSummary] = useState<Summary | null>(null);
  const stats = useRef({ turns: 0, words: 0, corrections: 0, pron: [] as number[], started: 0 });
  const endRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const lines = useMemo(() => (char ? shadowLines(char) : []), [char]);
  const [shIdx, setShIdx] = useState(0);
  const [shScores, setShScores] = useState<number[]>([]);
  const [shHeard, setShHeard] = useState<string | null>(null);
  const [shResult, setShResult] = useState<null | { score: number; xp: number }>(null);

  useEffect(() => {
    if (!char) return;
    stats.current.started = Date.now();
    speak(opening(char, scene)[0].es, { rate: char.voice.rate, pitch: char.voice.pitch, force: true });
    return () => {
      stopSpeaking();
      recRef.current?.stop();
    };
  }, [char, scene]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, suggestions]);

  if (!char) return null;
  const goal = scene?.goals[goalIndex];
  const sceneDone = !!scene && goalIndex >= scene.goals.length;
  const speech = typeof window !== "undefined" && isSpeechSupported();

  const say = (text: string) => {
    if (voice) speak(text, { rate: char.voice.rate, pitch: char.voice.pitch, force: true });
  };

  const send = async (raw: string) => {
    const message = raw.trim();
    if (!message || busy) return;
    setInput("");
    setSuggestions([]);
    const local = respond(char, message, { memory, scene, goalIndex, turn: stats.current.turns });
    const st = stats.current;
    st.turns += 1;
    st.words += message.split(/\s+/).filter(Boolean).length;
    if (local.correction) st.corrections += 1;
    setMemory(local.memory);
    setGoalIndex(local.goalIndex);
    let reply = local.reply;
    let correction = local.correction;
    if (state.aiAvailable) {
      setBusy(true);
      try {
        const history = msgs.map((m) => ({
          role: m.from === "me" ? "user" : "assistant",
          content: m.es,
        }));
        const res = await api<{
          reply: {
            reply: string;
            replyAr?: string;
            correction: { original: string; corrected: string; note: string } | null;
            suggestions: string[];
          };
        }>("/api/chat", {
          mode: "character-ai",
          characterId,
          sceneId,
          goalIndex: local.goalIndex,
          message,
          history,
          memory: local.memory,
          day,
        });
        reply = {
          es: res.reply.reply,
          ar: res.reply.replyAr ?? "",
          suggestions: res.reply.suggestions.length ? res.reply.suggestions : local.reply.suggestions,
        };
        correction = res.reply.correction ?? local.correction;
      } catch {
        // الرد المحلي
      } finally {
        setBusy(false);
      }
    }
    setMsgs((prev) => [
      ...prev,
      { from: "me", es: message, correction },
      { from: "char", es: reply.es, ar: reply.ar },
    ]);
    setSuggestions(reply.suggestions);
    sfx(local.goalDone ? "correct" : "click");
    if (local.sceneDone) sfx("complete");
    say(reply.es);
  };

  const startMic = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    setListening(true);
    recRef.current = listenOnce(
      (alts) => {
        const best = alts
          .map((t) => ({ t, s: Math.max(0, ...suggestions.map((x) => similarity(t, x))) }))
          .sort((a, b) => b.s - a.s)[0];
        stats.current.pron.push(best.s > 0 ? best.s : 0.85);
        setListening(false);
        void send(best.t);
      },
      (err) => {
        toast(err, "err");
        setListening(false);
      },
      () => setListening(false),
    );
  };

  const finish = async () => {
    stopSpeaking();
    const st = stats.current;
    const pron = st.pron.length
      ? Math.round((st.pron.reduce((a, b) => a + b, 0) / st.pron.length) * 100)
      : null;
    try {
      const res = await api<{ xpGained: number; stars: number }>("/api/chat", {
        mode: "character",
        characterId,
        sceneId,
        turns: st.turns,
        words: st.words,
        corrections: st.corrections,
        goalsDone: goalIndex,
        seconds: Math.round((Date.now() - st.started) / 1000),
        day,
      });
      setSummary({
        xp: res.xpGained,
        stars: res.stars,
        turns: st.turns,
        words: st.words,
        corrections: st.corrections,
        pron,
      });
      sfx("complete");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  };

  const startShadow = () => {
    setTab("shadow");
    setShIdx(0);
    setShScores([]);
    setShResult(null);
    setShHeard(null);
    speak(lines[0].es, { rate: char.voice.rate, pitch: char.voice.pitch, force: true });
  };

  const finishShadow = async (scores: number[]) => {
    const score = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100);
    try {
      const res = await api<{ xpGained: number }>("/api/chat", {
        mode: "shadowing",
        characterId,
        lines: scores.length,
        score,
        seconds: 120,
        day,
      });
      setShResult({ score, xp: res.xpGained });
      sfx(score >= 70 ? "complete" : "click");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  };

  const shadowNext = (value: number, heard: string | null) => {
    const next = [...shScores, value];
    setShScores(next);
    setShHeard(heard);
    sfx(value >= 0.7 ? "correct" : "wrong");
    if (shIdx + 1 < lines.length) {
      setShIdx(shIdx + 1);
      setTimeout(
        () => speak(lines[shIdx + 1].es, { rate: char.voice.rate, pitch: char.voice.pitch, force: true }),
        500,
      );
    } else {
      void finishShadow(next);
    }
  };

  const shadowListen = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    setListening(true);
    recRef.current = listenOnce(
      (alts) => {
        const target = lines[shIdx].es;
        const best = alts
          .map((t) => ({ t, s: similarity(t, target) }))
          .sort((a, b) => b.s - a.s)[0];
        setListening(false);
        shadowNext(best.s, best.t);
      },
      (err) => {
        toast(err, "err");
        setListening(false);
      },
      () => setListening(false),
    );
  };

  if (summary) {
    const ratio = summary.corrections / Math.max(1, summary.turns);
    const advice =
      ratio > 0.4
        ? "لاحظت أخطاء متكررة. راجع القواعد المرتبطة ثم أعد المحادثة."
        : summary.pron !== null && summary.pron < 70
          ? "حاول التحدث ببطء ووضوح أكثر، واستمع للجملة قبل تقليدها."
          : "أداء رائع! جرّب شخصية أخرى أو مهمة أصعب.";
    const cells = [
      { label: "رسائل", value: summary.turns, tone: "bg-brand-soft text-brand-ink" },
      { label: "كلمات", value: summary.words, tone: "bg-ocean-soft text-ocean-ink" },
      { label: "تصحيحات", value: summary.corrections, tone: "bg-sun-soft text-sun-ink" },
      { label: "النطق", value: summary.pron === null ? "—" : `${summary.pron}%`, tone: "bg-mint-soft text-mint-ink" },
    ];
    return (
      <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
        <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center p-5 text-center">
          <Mascot mood="cheer" size={140} className="animate-floaty" />
          <h1 className="mt-2 text-2xl font-extrabold">
            {scene ? "انتهت المهمة 🎉" : "محادثة ممتازة 🎉"}
          </h1>
          {scene ? (
            <div className="mt-2 flex items-center gap-2">
              <Stars n={summary.stars} size={28} />
            </div>
          ) : null}
          <p className="mt-1 text-muted">
            {char.name} · +{summary.xp} XP
          </p>
          <div className="mt-5 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
            {cells.map((c) => (
              <div key={c.label} className={cn("rounded-2xl border-b-4 border-black/10 p-3", c.tone)}>
                <div className="text-xs font-bold opacity-80">{c.label}</div>
                <div className="mt-1 text-2xl font-extrabold">{c.value}</div>
              </div>
            ))}
          </div>
          <Card className="mt-4 w-full text-sm font-bold">{advice}</Card>
          <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
            <Btn size="lg" className="flex-1" onClick={() => go("characters")}>
              شخصيات أخرى
            </Btn>
            <Btn size="lg" variant="white" className="flex-1" onClick={() => go("path")}>
              إلى المسار
            </Btn>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-paper">
      {/* الشريط العلوي */}
      <div className="border-b-2 border-sand bg-surface">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              go("characters");
            }}
            aria-label="رجوع"
            className="rounded-full p-1.5 text-muted hover:bg-sand/60 hover:text-ink"
          >
            <ArrowRight size={22} />
          </button>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-2xl">
            {char.avatar}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 font-extrabold leading-tight">
              {char.name} <span>{char.flag}</span>
            </div>
            <div className="truncate text-xs font-bold text-muted">{char.role}</div>
          </div>
          <button
            type="button"
            onClick={() => setShowAr((s) => !s)}
            aria-label="الترجمة"
            className={cn("rounded-full p-2", showAr ? "bg-brand-soft text-brand-ink" : "text-muted")}
          >
            <Languages size={20} />
          </button>
          <button
            type="button"
            onClick={() => setVoice((v) => !v)}
            aria-label="الصوت"
            className={cn("rounded-full p-2", voice ? "bg-brand-soft text-brand-ink" : "text-muted")}
          >
            {voice ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          {tab === "chat" ? (
            <Btn size="sm" variant="soft" onClick={() => void finish()}>
              إنهاء
            </Btn>
          ) : null}
        </div>
        <div className="mx-auto flex w-full max-w-2xl gap-2 px-3 pb-2">
          <button
            type="button"
            onClick={() => setTab("chat")}
            className={cn(
              "flex-1 rounded-xl py-1.5 text-sm font-extrabold",
              tab === "chat" ? "bg-brand text-white" : "bg-paper text-muted",
            )}
          >
            💬 المحادثة
          </button>
          <button
            type="button"
            onClick={startShadow}
            className={cn(
              "flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-sm font-extrabold",
              tab === "shadow" ? "bg-brand text-white" : "bg-paper text-muted",
            )}
          >
            <Headphones size={16} /> تمرين النطق
          </button>
        </div>
      </div>

      {tab === "chat" ? (
        <>
          {scene ? (
            <div className="mx-auto w-full max-w-2xl px-3 pt-2">
              <Card className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold">
                    {scene.icon} {scene.titleAr}
                  </div>
                  <span className="text-xs font-bold text-muted">
                    {Math.min(goalIndex, scene.goals.length)}/{scene.goals.length}
                  </span>
                </div>
                <Progress
                  value={(goalIndex / scene.goals.length) * 100}
                  className="mt-2 h-2"
                  color="bg-brand"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {scene.goals.map((g, i) => (
                    <span
                      key={g.id}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                        i < goalIndex
                          ? "bg-mint-soft text-mint-ink"
                          : i === goalIndex
                            ? "bg-brand-soft text-brand-ink"
                            : "bg-paper text-muted",
                      )}
                    >
                      {i < goalIndex ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                      {g.hint.split(":")[0]}
                    </span>
                  ))}
                </div>
                {goal ? (
                  <p className="mt-2 text-xs font-bold text-muted">💡 {goal.hint}</p>
                ) : (
                  <p className="mt-2 text-xs font-extrabold text-mint-ink">
                    🎉 أكملت كل أهداف المهمة!
                  </p>
                )}
              </Card>
            </div>
          ) : null}

          <div className="mx-auto w-full max-w-2xl flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {msgs.map((m, i) =>
              m.from === "char" ? (
                <div key={i} className="animate-rise flex items-end gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-xl">
                    {char.avatar}
                  </span>
                  <div className="max-w-[82%] rounded-3xl rounded-ee-md border-2 border-sand bg-surface px-4 py-2.5">
                    <div className="flex items-start gap-2">
                      <AudioBtn text={m.es} size="sm" className="mt-0.5" />
                      <Es className="text-lg font-bold">{m.es}</Es>
                    </div>
                    {showAr && m.ar ? <div className="mt-1 text-sm text-muted">{m.ar}</div> : null}
                  </div>
                </div>
              ) : (
                <div key={i} className="animate-rise flex flex-col items-end gap-1">
                  <div className="max-w-[82%] rounded-3xl rounded-es-md bg-brand px-4 py-2.5 text-white">
                    <Es className="text-lg font-bold">{m.es}</Es>
                  </div>
                  {m.correction ? (
                    <div className="max-w-[85%] rounded-2xl border-2 border-sun-dark bg-sun-soft px-3 py-2 text-sm font-bold">
                      ✏️ التصحيح: <Es className="font-extrabold">{m.correction.corrected}</Es>
                      {m.correction.note ? (
                        <div className="text-xs font-normal text-muted">{m.correction.note}</div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ),
            )}
            {busy ? <div className="text-sm font-bold text-muted">{char.name} يكتب...</div> : null}
            <div ref={endRef} />
          </div>

          <div className="border-t-2 border-sand bg-surface">
            <div className="mx-auto w-full max-w-2xl px-3 py-2">
              {sceneDone ? (
                <Btn size="lg" variant="mint" className="mb-2 w-full" onClick={() => void finish()}>
                  🎉 اعرض نتيجة المهمة
                </Btn>
              ) : null}
              {suggestions.length ? (
                <div dir="ltr" className="mb-2 flex flex-wrap gap-1.5">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-full border-2 border-sand bg-paper px-3 py-1.5 font-es text-sm font-bold hover:border-brand/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              ) : null}
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(input);
                }}
              >
                {speech ? (
                  <button
                    type="button"
                    onClick={startMic}
                    aria-label="تحدث"
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-b-4 text-white",
                      listening
                        ? "animate-pulse border-coral-dark bg-coral"
                        : "border-brand-dark bg-brand",
                    )}
                  >
                    <Mic size={20} />
                  </button>
                ) : null}
                <input
                  dir="ltr"
                  lang="es"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Escribe en español..."
                  className="flex-1 rounded-2xl border-2 border-sand bg-paper px-4 py-2.5 font-es font-bold outline-none focus:border-brand"
                />
                <Btn type="submit" disabled={busy || !input.trim()} className="h-11 px-4">
                  <Send size={18} />
                </Btn>
              </form>
            </div>
          </div>
        </>
      ) : (
        <div className="mx-auto w-full max-w-lg flex-1 overflow-y-auto p-4">
          {shResult ? (
            <div className="text-center">
              <Mascot mood={shResult.score >= 70 ? "cheer" : "idle"} size={130} className="mx-auto animate-floaty" />
              <h2 className="mt-2 text-2xl font-extrabold">انتهى تمرين النطق 🎉</h2>
              <p className="mt-1 text-muted">
                دقة النطق {shResult.score}% · +{shResult.xp} XP
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <Btn size="lg" className="flex-1" onClick={startShadow}>
                  تمرين جديد
                </Btn>
                <Btn size="lg" variant="white" className="flex-1" onClick={() => setTab("chat")}>
                  العودة للمحادثة
                </Btn>
              </div>
            </div>
          ) : (
            <>
              <Progress value={(shIdx / lines.length) * 100} className="h-3" color="bg-brand" />
              <div className="mt-2 text-center text-xs font-bold text-muted">
                جملة {shIdx + 1} من {lines.length} · استمع ثم أعد الجملة
              </div>
              <Card className="mt-3 text-center">
                <Es className="text-2xl font-extrabold">{lines[shIdx].es}</Es>
                <div className="mt-1 text-sm text-muted">{lines[shIdx].ar}</div>
                <div className="mt-3 flex justify-center gap-2">
                  <AudioBtn
                    text={lines[shIdx].es}
                    size="lg"
                    className="mx-0"
                  />
                  <AudioBtn text={lines[shIdx].es} size="lg" slow />
                </div>
              </Card>
              {shHeard ? (
                <Card className="mt-3 text-center">
                  <div className="text-xs font-bold text-muted">ما سمعته:</div>
                  <Es className="font-bold">{shHeard}</Es>
                  <div
                    className={cn(
                      "text-sm font-extrabold",
                      (shScores[shScores.length - 1] ?? 0) >= 0.7 ? "text-mint-ink" : "text-coral-ink",
                    )}
                  >
                    الدقة {Math.round((shScores[shScores.length - 1] ?? 0) * 100)}%
                  </div>
                </Card>
              ) : null}
              <div className="mt-5 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={shadowListen}
                  aria-label="ابدأ التسجيل"
                  className={cn(
                    "flex h-20 w-20 items-center justify-center rounded-full border-b-8 text-white transition active:translate-y-1",
                    listening ? "animate-pulse border-coral-dark bg-coral" : "border-brand-dark bg-brand",
                  )}
                >
                  <Mic size={34} />
                </button>
                <div className="text-sm font-bold text-muted">
                  {listening ? "تحدث الآن... 🎙️" : "اضغط على الميكروفون وأعد الجملة"}
                </div>
                <button
                  type="button"
                  onClick={() => shadowNext(0, null)}
                  className="text-sm font-bold text-muted underline hover:text-ink"
                >
                  لا أستطيع التحدث الآن
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
