"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Send } from "lucide-react";
import { useApp } from "./AppShell";
import { askAssistant, type AssistantAnswer } from "@/lib/assistant";
import { AudioBtn, Btn, Card, Es } from "./ui";
import { Mascot } from "./Mascot";

type Msg = { from: "me" | "bot"; text: string; answer?: AssistantAnswer };

const STARTERS = [
  "كيف أقول «شكراً»؟",
  "ما الفرق بين ser و estar؟",
  "صرّف فعل hablar في الماضي",
  "ما معنى «embarazada»؟",
  "كم الساعة بالإسبانية؟",
  "كيف أقول 2026؟",
];

export default function AssistantView() {
  const { go } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);

  const ask = (q: string) => {
    const t = q.trim();
    if (!t) return;
    const answer = askAssistant(t);
    setMsgs((m) => [...m, { from: "me", text: t }, { from: "bot", text: answer.text, answer }]);
    setInput("");
  };

  const last = msgs[msgs.length - 1];
  const suggestions = last?.from === "bot" ? (last.answer?.suggestions ?? []) : STARTERS;

  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => go("characters")}
          aria-label="رجوع"
          className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
        >
          <ArrowRight size={24} />
        </button>
        <Mascot size={40} />
        <div className="min-w-0 flex-1">
          <div className="font-extrabold">المساعد الذكي</div>
          <div className="text-xs font-bold text-muted">ترجمة، قواعد، تصريف، أرقام، وقت</div>
        </div>
      </div>

      <div className="space-y-3">
        {msgs.length === 0 ? (
          <Card className="text-center">
            <Mascot size={90} className="mx-auto" />
            <p className="mt-2 font-bold">¡Hola! اسألني عن أي كلمة أو قاعدة أو فعل.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  className="rounded-full border-2 border-sand bg-paper px-3 py-1.5 text-sm font-bold hover:border-brand/40"
                >
                  {s}
                </button>
              ))}
            </div>
          </Card>
        ) : null}

        {msgs.map((m, i) =>
          m.from === "me" ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[80%] rounded-3xl rounded-es-md bg-brand px-4 py-2.5 font-bold text-white">
                {m.text}
              </div>
            </div>
          ) : (
            <div key={i} className="flex items-start gap-2">
              <Mascot size={36} className="mt-1 shrink-0" />
              <Card className="min-w-0 flex-1 p-3.5">
                <p className="font-bold leading-relaxed">{m.text}</p>
                {m.answer?.items?.length ? (
                  <div className="mt-2 space-y-1.5">
                    {m.answer.items.map((it, j) => (
                      <div
                        key={j}
                        className="flex items-center gap-2 rounded-2xl border-2 border-sand bg-paper px-3 py-2"
                      >
                        <AudioBtn text={it.es} size="sm" />
                        <div className="min-w-0">
                          <Es className="font-extrabold">{it.es}</Es>
                          <div className="text-sm text-muted">
                            {it.ar}
                            {it.note ? ` · ${it.note}` : ""}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                {m.answer?.table ? (
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr>
                          {m.answer.table.headers.map((h, j) => (
                            <th
                              key={j}
                              className="border-b-2 border-sand px-3 py-1.5 text-start font-extrabold text-brand-ink"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {m.answer.table.rows.map((row, j) => (
                          <tr key={j} className="odd:bg-paper/60">
                            <td className="border-b border-sand/60 px-3 py-1.5">
                              <Es className="text-xs font-bold text-muted">{row[0]}</Es>
                            </td>
                            <td className="border-b border-sand/60 px-3 py-1.5">
                              <Es className="font-extrabold">{row[1]}</Es>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
                {m.answer?.topicId ? (
                  <Btn
                    variant="soft"
                    size="sm"
                    className="mt-3"
                    onClick={() => go("grammar-topic", m.answer?.topicId)}
                  >
                    📐 افتح الشرح الكامل
                  </Btn>
                ) : null}
              </Card>
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      {suggestions.length ? (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (s === "افتح الشرح الكامل" && last?.answer?.topicId) {
                  go("grammar-topic", last.answer.topicId);
                  return;
                }
                ask(s);
              }}
              className="rounded-full border-2 border-sand bg-surface px-3 py-1.5 text-sm font-bold hover:border-brand/40"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اكتب سؤالك..."
          className="flex-1 rounded-2xl border-2 border-sand bg-surface px-4 py-3 font-bold outline-none focus:border-brand"
        />
        <Btn type="submit" size="lg" disabled={!input.trim()}>
          <Send size={20} />
        </Btn>
      </form>
    </div>
  );
}
