"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Mic } from "lucide-react";
import type { Answer, Exercise } from "@/lib/exercises";
import { shuffle } from "@/lib/exercises";
import { isSpeechSupported, listenOnce, sfx, speak } from "@/lib/audio";
import { similarity } from "@/lib/normalize";
import { AudioBtn, Es, cn } from "./ui";
import { Mascot } from "./Mascot";

export type ExProps = {
  ex: Exercise;
  answer: Answer;
  setAnswer: (a: Answer) => void;
  checked: boolean;
  ok: boolean | null;
  inputRef?: RefObject<HTMLInputElement | null>;
};

function Prompt({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-extrabold sm:text-2xl">{children}</h2>;
}

function optionClass(state: "idle" | "selected" | "correct" | "wrong"): string {
  switch (state) {
    case "selected":
      return "border-brand bg-brand-soft text-brand-ink";
    case "correct":
      return "border-mint-dark bg-mint text-white";
    case "wrong":
      return "border-coral-dark bg-coral text-white";
    default:
      return "border-sand bg-surface text-ink hover:bg-paper";
  }
}

function ChoiceEx({ ex, answer, setAnswer, checked }: ExProps) {
  useEffect(() => {
    if (ex.kind === "choice" && ex.dir === "es2ar") speak(ex.prompt);
  }, [ex]);

  if (ex.kind !== "choice") return null;
  const promptIsEs = ex.dir === "es2ar";
  return (
    <div>
      <Prompt>{promptIsEs ? "ما معنى هذه الجملة؟" : "كيف تقولها بالإسبانية؟"}</Prompt>
      <div className="mt-4 flex items-center justify-center gap-3 rounded-3xl border-2 border-sand bg-surface p-5">
        {promptIsEs ? (
          <>
            <AudioBtn text={ex.prompt} />
            <Es className="text-center text-xl font-extrabold sm:text-2xl">{ex.prompt}</Es>
          </>
        ) : (
          <span className="text-center text-xl font-extrabold sm:text-2xl">{ex.prompt}</span>
        )}
      </div>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {ex.options.map((o, i) => {
          const selected = answer.choice === i;
          const state = checked
            ? o.correct
              ? "correct"
              : selected
                ? "wrong"
                : "idle"
            : selected
              ? "selected"
              : "idle";
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (checked) return;
                sfx("click");
                setAnswer({ ...answer, choice: i });
                if (o.lang === "es") speak(o.text);
              }}
              className={cn(
                "btn3d justify-start rounded-2xl px-4 py-3 text-start text-base",
                optionClass(state),
              )}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/8 text-xs font-extrabold">
                {i + 1}
              </span>
              {o.lang === "es" ? (
                <Es className="font-bold">{o.text}</Es>
              ) : (
                <span className="font-bold">{o.text}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BankEx({ ex, answer, setAnswer, checked, ok }: ExProps) {
  if (ex.kind !== "bank") return null;
  const picked = answer.bank ?? [];
  const tile = (state: "idle" | "used" | "correct" | "wrong") =>
    cn(
      "btn3d rounded-xl px-3 py-2 font-bold",
      state === "used" && "border-brand-dark bg-brand text-white",
      state === "correct" && "border-mint-dark bg-mint text-white",
      state === "wrong" && "border-coral-dark bg-coral text-white",
      state === "idle" && "border-sand bg-surface text-ink hover:bg-paper",
    );
  return (
    <div>
      <Prompt>رتّب الكلمات لتترجم الجملة</Prompt>
      <div className="mt-4 rounded-3xl border-2 border-sand bg-surface p-5 text-center text-xl font-extrabold">
        {ex.promptAr}
      </div>
      <div
        dir="ltr"
        className="mt-4 flex min-h-20 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-sand bg-surface/60 p-3"
      >
        {picked.map((ti, pos) => (
          <button
            key={`${ti}-${pos}`}
            type="button"
            onClick={() => {
              if (checked) return;
              sfx("click");
              setAnswer({ ...answer, bank: picked.filter((_, k) => k !== pos) });
            }}
            className={tile(checked ? (ok ? "correct" : "wrong") : "used")}
          >
            <Es>{ex.tokens[ti]}</Es>
          </button>
        ))}
      </div>
      <div dir="ltr" className="mt-4 flex flex-wrap justify-center gap-2">
        {ex.tokens.map((t, i) => (
          <button
            key={i}
            type="button"
            disabled={checked || picked.includes(i)}
            onClick={() => {
              sfx("click");
              setAnswer({ ...answer, bank: [...picked, i] });
            }}
            className={cn(tile("idle"), picked.includes(i) && "invisible")}
          >
            <Es>{t}</Es>
          </button>
        ))}
      </div>
    </div>
  );
}

function TextInput({
  value,
  onChange,
  checked,
  ok,
  inputRef,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  checked: boolean;
  ok: boolean | null;
  inputRef?: RefObject<HTMLInputElement | null>;
  placeholder: string;
}) {
  return (
    <>
      <input
        ref={inputRef}
        dir="ltr"
        lang="es"
        disabled={checked}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        className={cn(
          "mt-4 w-full rounded-2xl border-2 px-4 py-3.5 font-es text-lg font-bold outline-none",
          checked
            ? ok
              ? "border-mint bg-mint-soft"
              : "border-coral bg-coral-soft"
            : "border-sand bg-surface focus:border-brand",
        )}
      />
      <p className="mt-2 text-xs text-muted">
        لا تقلق بشأن علامات النبر (á, é, ñ) — تُقبل الإجابة بدونها.
      </p>
    </>
  );
}

function TypeEx({ ex, answer, setAnswer, checked, ok, inputRef }: ExProps) {
  if (ex.kind !== "type") return null;
  return (
    <div>
      <Prompt>اكتب الترجمة بالإسبانية</Prompt>
      <div className="mt-4 rounded-3xl border-2 border-sand bg-surface p-5 text-center text-xl font-extrabold">
        {ex.promptAr}
      </div>
      <TextInput
        value={answer.text ?? ""}
        onChange={(v) => setAnswer({ ...answer, text: v })}
        checked={checked}
        ok={ok}
        inputRef={inputRef}
        placeholder="Escribe aquí..."
      />
    </div>
  );
}

function ListenEx({ ex, answer, setAnswer, checked, ok, inputRef }: ExProps) {
  useEffect(() => {
    if (ex.kind === "listen") speak(ex.audio);
  }, [ex]);

  if (ex.kind !== "listen") return null;
  return (
    <div>
      <Prompt>{ex.mode === "choose" ? "ماذا تسمع؟" : "اكتب ما تسمعه"}</Prompt>
      <div className="mt-4 flex items-center justify-center gap-3">
        <AudioBtn text={ex.audio} size="lg" />
        <AudioBtn text={ex.audio} size="lg" slow />
      </div>
      {ex.mode === "choose" ? (
        <div className="mt-5 grid gap-2.5">
          {ex.options.map((o, i) => {
            const selected = answer.choice === i;
            const isCorrect = o === ex.answer;
            const state = checked
              ? isCorrect
                ? "correct"
                : selected
                  ? "wrong"
                  : "idle"
              : selected
                ? "selected"
                : "idle";
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (checked) return;
                  sfx("click");
                  setAnswer({ ...answer, choice: i });
                }}
                className={cn(
                  "btn3d justify-start rounded-2xl px-4 py-3 text-start text-base",
                  optionClass(state),
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/8 text-xs font-extrabold">
                  {i + 1}
                </span>
                <Es className="font-bold">{o}</Es>
              </button>
            );
          })}
        </div>
      ) : (
        <TextInput
          value={answer.text ?? ""}
          onChange={(v) => setAnswer({ ...answer, text: v })}
          checked={checked}
          ok={ok}
          inputRef={inputRef}
          placeholder="Escribe lo que oyes..."
        />
      )}
    </div>
  );
}

function MatchEx({ ex, answer, setAnswer, checked }: ExProps) {
  const pairs = useMemo(() => (ex.kind === "match" ? ex.pairs : []), [ex]);
  const [selEs, setSelEs] = useState<number | null>(null);
  const [selAr, setSelAr] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [flashPair, setFlashPair] = useState<[number, number] | null>(null);
  const order = useMemo(
    () => ({
      es: shuffle(pairs.map((_, i) => i)),
      ar: shuffle(pairs.map((_, i) => i)),
    }),
    [pairs],
  );

  useEffect(() => {
    setAnswer({ ...answer, match: { done: matched.length === pairs.length, mistakes } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matched, mistakes]);

  if (ex.kind !== "match") return null;

  const tryPair = (e: number, a: number) => {
    if (e === a) {
      const next = [...matched, e];
      setMatched(next);
      sfx("correct");
      speak(pairs[e].es);
    } else {
      setMistakes((m) => m + 1);
      setFlashPair([e, a]);
      sfx("wrong");
      setTimeout(() => setFlashPair(null), 450);
    }
    setSelEs(null);
    setSelAr(null);
  };

  const pickEs = (i: number) => {
    if (matched.includes(i)) return;
    setSelEs(i);
    speak(pairs[i].es);
    if (selAr !== null) tryPair(i, selAr);
  };
  const pickAr = (i: number) => {
    if (matched.includes(i)) return;
    setSelAr(i);
    if (selEs !== null) tryPair(selEs, i);
  };

  const tileClass = (i: number, selected: boolean) =>
    cn(
      "btn3d rounded-2xl px-3 py-3 text-base font-bold",
      matched.includes(i)
        ? "border-mint/50 bg-mint-soft text-mint-ink opacity-55"
        : flashPair && (flashPair[0] === i || flashPair[1] === i)
          ? "animate-shake border-coral-dark bg-coral text-white"
          : selected
            ? "border-brand bg-brand-soft text-brand-ink"
            : "border-sand bg-surface text-ink hover:bg-paper",
    );

  return (
    <div>
      <Prompt>طابق كل كلمة بمعناها</Prompt>
      <p className="mt-1 text-sm text-muted">اضغط على الكلمة الإسبانية ثم على معناها بالعربية.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          {order.es.map((i) => (
            <button
              key={i}
              type="button"
              disabled={matched.includes(i) || checked}
              onClick={() => pickEs(i)}
              className={cn("w-full", tileClass(i, selEs === i))}
            >
              <Es>{pairs[i].es}</Es>
            </button>
          ))}
        </div>
        <div className="space-y-2.5">
          {order.ar.map((i) => (
            <button
              key={i}
              type="button"
              disabled={matched.includes(i) || checked}
              onClick={() => pickAr(i)}
              className={cn("w-full", tileClass(i, selAr === i))}
            >
              {pairs[i].ar}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-center text-xs font-bold text-muted">
        <span dir="ltr">{matched.length} / {pairs.length}</span> · الأخطاء: {mistakes}
      </p>
    </div>
  );
}

function FillEx({ ex, answer, setAnswer, checked }: ExProps) {
  if (ex.kind !== "fill") return null;
  const chosen = answer.choice !== undefined ? ex.options[answer.choice] : null;
  return (
    <div>
      <Prompt>أكمل الجملة</Prompt>
      <div className="mt-4 rounded-3xl border-2 border-sand bg-surface p-5 text-center">
        <Es className="text-xl font-extrabold sm:text-2xl">
          {ex.before}
          <span
            className={cn(
              "mx-1 inline-block min-w-16 rounded-xl border-b-4 px-3 py-0.5",
              chosen ? "border-brand bg-brand-soft text-brand-ink" : "border-sand bg-sand/60 text-muted",
            )}
          >
            {chosen ?? "___"}
          </span>
          {ex.after}
        </Es>
        <div className="mt-2 text-sm text-muted">{ex.ar}</div>
      </div>
      <div dir="ltr" className="mt-5 flex flex-wrap justify-center gap-2.5">
        {ex.options.map((o, i) => {
          const selected = answer.choice === i;
          const isCorrect = o === ex.answer;
          const state = checked
            ? isCorrect
              ? "correct"
              : selected
                ? "wrong"
                : "idle"
            : selected
              ? "selected"
              : "idle";
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (checked) return;
                sfx("click");
                setAnswer({ ...answer, choice: i });
              }}
              className={cn("btn3d rounded-2xl px-5 py-3 text-lg", optionClass(state))}
            >
              <Es>{o}</Es>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SpeakEx({ ex, answer, setAnswer, checked }: ExProps) {
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [manualTranscript, setManualTranscript] = useState("");
  const recRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => recRef.current?.stop();
  }, []);

  if (ex.kind !== "speak") return null;
  const heard = answer.speak?.heard;
  const score = answer.speak?.score ?? 0;
  const nativeRecognition = isSpeechSupported();

  const start = () => {
    setMsg(null);
    setListening(true);
    recRef.current = listenOnce(
      (alts) => {
        const best = alts
          .map((t) => ({ t, s: similarity(t, ex.target) }))
          .sort((a, b) => b.s - a.s)[0];
        setAnswer({ ...answer, speak: { score: best.s, skipped: false, heard: best.t } });
        setListening(false);
      },
      (err) => {
        setMsg(err);
        setListening(false);
      },
      () => setListening(false),
    );
    if (!recRef.current) setListening(false);
  };

  return (
    <div>
      <Prompt>انطق الجملة بالإسبانية</Prompt>
      <div className="mt-4 rounded-3xl border-2 border-sand bg-surface p-5 text-center">
        <Es className="text-xl font-extrabold sm:text-2xl">{ex.target}</Es>
        <div className="mt-1 text-sm text-muted">{ex.ar}</div>
        <div className="mt-3 flex justify-center gap-2">
          <AudioBtn text={ex.target} />
          <AudioBtn text={ex.target} slow />
        </div>
      </div>
      <div className="mt-5 flex flex-col items-center gap-3">
        {nativeRecognition ? (
          <>
            <button
              type="button"
              onClick={start}
              disabled={listening || checked}
              aria-label="ابدأ التسجيل"
              className={cn(
                "flex h-20 w-20 items-center justify-center rounded-full border-b-8 text-white transition active:translate-y-1",
                listening ? "animate-pulse border-coral-dark bg-coral" : "border-brand-dark bg-brand",
              )}
            >
              <Mic size={34} />
            </button>
            <div className="text-sm font-bold text-muted">
              {listening ? "بسمعك دلوقتي… قولي الجملة كاملة 🎙️" : "اضغطي على الميكروفون، واستني إشارة الاستماع، وبعدها اتكلمي"}
            </div>
          </>
        ) : (
          <div className="w-full space-y-2">
            <label className="block text-sm font-bold text-muted">التعرّف الصوتي المباشر مش متاح في المتصفح ده</label>
            <input
              type="text"
              dir="auto"
              lang="es"
              value={manualTranscript}
              disabled={checked}
              onChange={(event) => {
                const value = event.target.value;
                setManualTranscript(value);
                if (value.trim()) {
                  setAnswer({ ...answer, speak: { score: similarity(value, ex.target), skipped: false, heard: value } });
                } else {
                  setAnswer({ ...answer, speak: undefined });
                }
              }}
              placeholder="استخدمي زر الميكروفون في لوحة مفاتيح الآيفون للإملاء بالإسبانية"
              className="w-full rounded-2xl border-2 border-sand bg-surface px-4 py-3 text-center text-base font-semibold text-ink outline-none focus:border-brand"
            />
            <p className="text-xs leading-5 text-muted">ده بديل مؤقت باستخدام الإملاء الموجود في لوحة مفاتيح الجهاز، مش تسجيل صوت مباشر من التطبيق.</p>
          </div>
        )}
        {heard ? (
          <div className="rounded-2xl border-2 border-sand bg-surface px-4 py-2 text-center">
            <div className="text-xs font-bold text-muted">ما سمعته:</div>
            <Es className="font-bold">{heard}</Es>
            <div
              className={cn(
                "text-sm font-extrabold",
                score >= 0.7 ? "text-mint-ink" : "text-coral-ink",
              )}
            >
              الدقة {Math.round(score * 100)}%
            </div>
          </div>
        ) : null}
        {msg ? <div className="text-sm font-bold text-coral-ink">{msg}</div> : null}
        {!checked ? (
          <button
            type="button"
            onClick={() => setAnswer({ ...answer, speak: { score: 1, skipped: true } })}
            className="text-sm font-bold text-muted underline hover:text-ink"
          >
            لا أستطيع التحدث الآن
          </button>
        ) : null}
      </div>
    </div>
  );
}

function FillTypeEx({ ex, answer, setAnswer, checked, ok, inputRef }: ExProps) {
  if (ex.kind !== "filltype") return null;
  return (
    <div>
      <Prompt>أكمل الجملة بالكلمة المناسبة</Prompt>
      <div className="mt-4 rounded-3xl border-2 border-sand bg-surface p-5 text-center">
        <Es className="text-xl font-extrabold sm:text-2xl">
          {ex.before}
          <span className="mx-1 inline-block min-w-20 rounded-xl border-b-4 border-brand bg-brand-soft px-3 py-0.5 text-brand-ink">
            {answer.text?.trim() || "___"}
          </span>
          {ex.after}
        </Es>
        <div className="mt-2 text-sm text-muted">{ex.ar}</div>
      </div>
      <TextInput
        value={answer.text ?? ""}
        onChange={(v) => setAnswer({ ...answer, text: v })}
        checked={checked}
        ok={ok}
        inputRef={inputRef}
        placeholder="Escribe la palabra..."
      />
      <p className="mt-1 text-center text-xs font-bold text-muted">عدد الحروف: {ex.letters}</p>
    </div>
  );
}

function DialogueEx({ ex, answer, setAnswer, checked }: ExProps) {
  useEffect(() => {
    if (ex.kind === "dialogue") speak(ex.a);
  }, [ex]);

  if (ex.kind !== "dialogue") return null;
  return (
    <div>
      <Prompt>أكمل الحوار بالرد المناسب</Prompt>
      <div className="mt-4 space-y-3">
        <div className="flex items-end gap-2">
          <Mascot size={44} className="shrink-0" />
          <div className="max-w-[85%] rounded-3xl rounded-ee-md border-2 border-sand bg-surface px-4 py-3">
            <div className="flex items-start gap-2">
              <AudioBtn text={ex.a} size="sm" className="mt-0.5" />
              <Es className="text-lg font-bold">{ex.a}</Es>
            </div>
            <div className="mt-1 text-sm text-muted">{ex.arA}</div>
          </div>
        </div>
        {checked ? (
          <div className="animate-rise flex justify-end">
            <div className="max-w-[85%] rounded-3xl rounded-es-md bg-mint px-4 py-3 text-white">
              <Es className="text-lg font-bold">{ex.answer}</Es>
              <div className="mt-1 text-sm opacity-90">{ex.arB}</div>
            </div>
          </div>
        ) : null}
      </div>
      <div className="mt-4 grid gap-2.5">
        {ex.options.map((o, i) => {
          const selected = answer.choice === i;
          const state = checked
            ? o.correct
              ? "correct"
              : selected
                ? "wrong"
                : "idle"
            : selected
              ? "selected"
              : "idle";
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (checked) return;
                sfx("click");
                setAnswer({ ...answer, choice: i });
                speak(o.text);
              }}
              className={cn(
                "btn3d justify-start rounded-2xl px-4 py-3 text-start text-base",
                optionClass(state),
              )}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/8 text-xs font-extrabold">
                {i + 1}
              </span>
              <Es className="font-bold">{o.text}</Es>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ExerciseView(props: ExProps) {
  switch (props.ex.kind) {
    case "choice":
      return <ChoiceEx {...props} />;
    case "bank":
      return <BankEx {...props} />;
    case "type":
      return <TypeEx {...props} />;
    case "listen":
      return <ListenEx {...props} />;
    case "match":
      return <MatchEx {...props} />;
    case "fill":
      return <FillEx {...props} />;
    case "filltype":
      return <FillTypeEx {...props} />;
    case "dialogue":
      return <DialogueEx {...props} />;
    case "speak":
      return <SpeakEx {...props} />;
  }
}
