"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Send, Sparkles } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { SCENARIOS, type Reply, type Scenario } from "@/lib/content/scenarios";
import { sfx, speak } from "@/lib/audio";
import { AudioBtn, Btn, Card, Es, cn } from "./ui";
import { Mascot } from "./Mascot";

type Bubble = { from: "bot" | "me" | "note"; es?: string; ar?: string; ok?: boolean };
type Correction = { original: string; corrected: string; note: string };
type AiMsg = {
  role: "user" | "assistant";
  content: string;
  replyAr?: string;
  correction?: Correction | null;
};

const STARTERS = [
  "¡Hola! ¿Cómo estás?",
  "Me llamo Karim. ¿Y tú?",
  "¿Qué significa «gracias»?",
  "Quiero un café, por favor.",
];

export default function ChatView() {
  const { state, day, api, go, toast } = useApp();
  const [mode, setMode] = useState<"home" | "scenario" | "ai">("home");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [used, setUsed] = useState<string[]>([]);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [finished, setFinished] = useState<null | { xp: number; correct: number; total: number }>(
    null,
  );
  const [showAr, setShowAr] = useState(true);

  const [aiMsgs, setAiMsgs] = useState<AiMsg[]>([]);
  const [aiLoaded, setAiLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== "ai" || aiLoaded) return;
    void api<{ messages: { role: string; content: string; correction: string | null }[] }>(
      "/api/chat",
    )
      .then((res) => {
        setAiMsgs(
          res.messages.map((m) => ({
            role: m.role === "user" ? "user" : "assistant",
            content: m.content,
            correction: m.correction ? (JSON.parse(m.correction) as Correction) : null,
          })),
        );
      })
      .catch(() => undefined)
      .finally(() => setAiLoaded(true));
  }, [mode, aiLoaded, api]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [bubbles, aiMsgs, mode]);

  const startScenario = (sc: Scenario) => {
    const first = sc.nodes[sc.start];
    setScenario(sc);
    setNodeId(sc.start);
    setBubbles([{ from: "bot", es: first.bot, ar: first.botAr }]);
    setUsed([]);
    setScore({ correct: 0, total: 0 });
    setFinished(null);
    setMode("scenario");
    speak(first.bot);
  };

  const choose = (reply: Reply) => {
    if (!scenario || !nodeId) return;
    const correct = score.correct + (reply.ok ? 1 : 0);
    const total = score.total + 1;
    setScore({ correct, total });
    sfx(reply.ok ? "correct" : "wrong");
    const next: Bubble[] = [...bubbles, { from: "me", es: reply.es, ar: reply.ar, ok: reply.ok }];
    if (reply.fb) next.push({ from: "note", ar: reply.fb });
    if (reply.next) {
      const node = scenario.nodes[reply.next];
      next.push({ from: "bot", es: node.bot, ar: node.botAr });
      setNodeId(reply.next);
      setUsed([]);
      speak(node.bot);
    } else {
      next.push({ from: "bot", es: scenario.end.es, ar: scenario.end.ar });
      setNodeId(null);
      speak(scenario.end.es);
      setFinished({ xp: 0, correct, total });
      void api<{ xpGained: number }>("/api/chat", {
        mode: "scenario",
        scenarioId: scenario.id,
        correct,
        total,
        day,
      })
        .then((res) => setFinished({ xp: res.xpGained, correct, total }))
        .catch((e: Error) => toast(e.message, "err"));
    }
    setBubbles(next);
  };

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || sending) return;
    const history = aiMsgs.map((m) => ({ role: m.role, content: m.content }));
    setAiMsgs((m) => [...m, { role: "user", content: message }]);
    setInput("");
    setSending(true);
    try {
      const res = await api<{ reply: { reply: string; replyAr?: string; correction: Correction | null } }>(
        "/api/chat",
        { mode: "ai", message, history, day },
      );
      setAiMsgs((m) => [
        ...m,
        {
          role: "assistant",
          content: res.reply.reply,
          replyAr: res.reply.replyAr,
          correction: res.reply.correction,
        },
      ]);
      speak(res.reply.reply);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSending(false);
    }
  };

  if (mode === "scenario" && scenario) {
    const node = nodeId ? scenario.nodes[nodeId] : null;
    return (
      <div className="mx-auto flex max-w-2xl flex-col">
        <div className="mb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("home")}
            aria-label="رجوع"
            className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
          >
            <ArrowRight size={24} />
          </button>
          <div className="min-w-0 flex-1">
            <Es className="text-lg font-extrabold leading-tight">{scenario.title}</Es>
            <div className="text-xs font-bold text-muted">{scenario.titleAr}</div>
          </div>
          <button
            type="button"
            onClick={() => setShowAr((s) => !s)}
            className="rounded-full border-2 border-sand bg-surface px-3 py-1 text-xs font-extrabold"
          >
            {showAr ? "إخفاء الترجمة" : "إظهار الترجمة"}
          </button>
        </div>

        <div className="space-y-3">
          {bubbles.map((b, i) =>
            b.from === "note" ? (
              <div
                key={i}
                className="animate-pop mx-auto max-w-md rounded-2xl border-2 border-sun-dark bg-sun-soft px-3.5 py-2 text-sm font-bold text-ink"
              >
                💡 {b.ar}
              </div>
            ) : b.from === "bot" ? (
              <div key={i} className="animate-rise flex items-end gap-2">
                <Mascot size={40} className="shrink-0" />
                <div className="max-w-[80%] rounded-3xl rounded-ee-md border-2 border-sand bg-surface px-4 py-2.5">
                  <div className="flex items-start gap-2">
                    <AudioBtn text={b.es ?? ""} size="sm" className="mt-0.5" />
                    <Es className="text-lg font-bold">{b.es}</Es>
                  </div>
                  {showAr && b.ar ? <div className="mt-1 text-sm text-muted">{b.ar}</div> : null}
                </div>
              </div>
            ) : (
              <div key={i} className="animate-rise flex justify-end">
                <div
                  className={cn(
                    "max-w-[80%] rounded-3xl rounded-es-md px-4 py-2.5 text-white",
                    b.ok === false ? "bg-coral" : "bg-brand",
                  )}
                >
                  <Es className="text-lg font-bold">{b.es}</Es>
                  {showAr && b.ar ? <div className="mt-1 text-sm opacity-90">{b.ar}</div> : null}
                </div>
              </div>
            ),
          )}
          <div ref={endRef} />
        </div>

        {node ? (
          <div className="mt-5">
            <div className="mb-2 text-xs font-extrabold text-muted">اختر ردّك:</div>
            <div className="space-y-2">
              {node.replies.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={used.includes(r.es)}
                  onClick={() => {
                    setUsed((u) => [...u, r.es]);
                    choose(r);
                  }}
                  className="btn3d w-full rounded-2xl border-sand bg-surface px-4 py-3 text-start hover:bg-paper disabled:opacity-40"
                >
                  <Es className="font-bold">{r.es}</Es>
                  {showAr ? <div className="text-sm font-normal text-muted">{r.ar}</div> : null}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {finished ? (
          <Card className="mt-5 text-center">
            <Mascot mood="cheer" size={110} className="mx-auto" />
            <h3 className="text-xl font-extrabold">أنهيت المحادثة 🎉</h3>
            <p className="mt-1 text-muted">
              {finished.correct} من {finished.total} ردود مناسبة · +{finished.xp} XP
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Btn className="flex-1" onClick={() => setMode("home")}>
                محادثة أخرى
              </Btn>
              <Btn variant="white" className="flex-1" onClick={() => go("path")}>
                إلى المسار
              </Btn>
            </div>
          </Card>
        ) : null}
      </div>
    );
  }

  if (mode === "ai") {
    return (
      <div className="mx-auto flex max-w-2xl flex-col">
        <div className="mb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("home")}
            aria-label="رجوع"
            className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
          >
            <ArrowRight size={24} />
          </button>
          <Mascot size={40} />
          <div className="min-w-0 flex-1">
            <div className="font-extrabold">المعلم الذكي «لورو»</div>
            <div className="text-xs font-bold text-muted">محادثة حرة مع تصحيح فوري</div>
          </div>
        </div>

        <div className="space-y-3">
          {aiMsgs.length === 0 ? (
            <Card className="text-center">
              <Mascot size={90} className="mx-auto" />
              <p className="mt-2 font-bold">¡Hola! اكتب لي بالإسبانية وسأرد عليك وأصحّح أخطاءك.</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-full border-2 border-sand bg-paper px-3 py-1.5 font-es text-sm font-bold hover:border-brand/40"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Card>
          ) : null}
          {aiMsgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="flex flex-col items-end gap-1">
                <div className="max-w-[80%] rounded-3xl rounded-es-md bg-brand px-4 py-2.5 text-white">
                  <Es className="text-lg font-bold">{m.content}</Es>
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
            ) : (
              <div key={i} className="flex items-end gap-2">
                <Mascot size={40} className="shrink-0" />
                <div className="max-w-[80%] rounded-3xl rounded-ee-md border-2 border-sand bg-surface px-4 py-2.5">
                  <div className="flex items-start gap-2">
                    <AudioBtn text={m.content} size="sm" className="mt-0.5" />
                    <Es className="text-lg font-bold">{m.content}</Es>
                  </div>
                  {m.replyAr ? <div className="mt-1 text-sm text-muted">{m.replyAr}</div> : null}
                </div>
              </div>
            ),
          )}
          {sending ? <div className="text-sm font-bold text-muted">لورو يكتب...</div> : null}
          <div ref={endRef} />
        </div>

        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <input
            dir="ltr"
            lang="es"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe en español..."
            className="flex-1 rounded-2xl border-2 border-sand bg-surface px-4 py-3 font-es font-bold outline-none focus:border-brand"
          />
          <Btn type="submit" size="lg" disabled={sending || !input.trim()}>
            <Send size={20} />
          </Btn>
        </form>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="المحادثة"
        subtitle="تدرّب على مواقف حقيقية وردّ بالإسبانية"
        icon={<span className="text-3xl">💬</span>}
      />

      {state.aiAvailable ? (
        <button
          type="button"
          onClick={() => setMode("ai")}
          className="card mb-4 flex w-full items-center gap-3 border-brand/40 bg-brand-soft/60 p-4 text-start transition hover:-translate-y-0.5"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
            <Sparkles size={28} />
          </span>
          <div className="min-w-0">
            <div className="font-extrabold">محادثة حرة مع المعلم الذكي</div>
            <div className="text-sm text-muted">اكتب ما تشاء بالإسبانية واحصل على تصحيح فوري</div>
          </div>
        </button>
      ) : (
        <Card className="mb-4 border-brand/25 bg-brand-soft/40 text-sm">
          <span className="font-extrabold">🤖 المحادثة الحرة بالذكاء الاصطناعي</span>
          <p className="mt-1 text-muted">
            غير مفعّلة على هذا الخادم (تحتاج مفتاح <span className="font-es">AI_API_KEY</span>). في هذه الأثناء
            جرّب السيناريوهات التفاعلية أدناه — تعمل بدون إنترنت.
          </p>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => startScenario(sc)}
            className="card flex flex-col gap-2 p-4 text-start transition hover:-translate-y-0.5 hover:border-brand/40"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paper text-2xl">
                {sc.icon}
              </span>
              <div className="min-w-0">
                <Es className="text-lg font-extrabold leading-tight">{sc.title}</Es>
                <div className="font-bold text-muted">{sc.titleAr}</div>
              </div>
              <span className="ms-auto rounded-full bg-ocean-soft px-2.5 py-0.5 text-xs font-extrabold text-ocean-ink">
                {sc.level}
              </span>
            </div>
            <p className="text-sm text-muted">{sc.setting}</p>
            <div className="text-xs font-bold text-muted">
              {Object.keys(sc.nodes).length} جولات · اختر الرد الصحيح
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
