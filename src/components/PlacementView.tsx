"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useApp } from "./AppShell";
import { UNITS } from "@/lib/content";
import { shuffle } from "@/lib/exercises";
import { sfx } from "@/lib/audio";
import { Btn, Card, Es, Progress, cn } from "./ui";
import { Mascot } from "./Mascot";

type PQ = { es: string; answer: string; options: string[] };

function buildPlacement(): PQ[] {
  const out: PQ[] = [];
  const bands = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6],
  ];
  for (const band of bands) {
    const pool = shuffle(
      band.flatMap((i) =>
        (UNITS[i]?.lessons ?? []).flatMap((l) => l.phrases.map(([es, ar]) => ({ es, ar }))),
      ),
    );
    for (const p of pool.slice(0, 3)) {
      const wrong = shuffle(pool.filter((x) => x.ar !== p.ar))
        .slice(0, 3)
        .map((x) => x.ar);
      out.push({ es: p.es, answer: p.ar, options: shuffle([p.ar, ...wrong]) });
    }
  }
  return out;
}

export default function PlacementView() {
  const { day, api, go, toast } = useApp();
  const [phase, setPhase] = useState<"intro" | "quiz" | "done">("intro");
  const [qs] = useState<PQ[]>(() => buildPlacement());
  const [pos, setPos] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [level, setLevel] = useState(1);

  const finish = async (finalCorrect: number) => {
    setPhase("done");
    sfx("complete");
    try {
      const res = await api<{ level: number }>("/api/placement", {
        day,
        correct: finalCorrect,
        total: qs.length,
      });
      setLevel(res.level);
    } catch (e) {
      toast((e as Error).message, "err");
    }
  };

  const q = qs[pos];

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
      <div className="mx-auto w-full max-w-lg px-4 py-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go("path")}
            aria-label="إغلاق"
            className="rounded-full p-2 text-muted hover:bg-sand/60 hover:text-ink"
          >
            <X size={24} />
          </button>
          <h1 className="text-lg font-extrabold">اختبار تحديد المستوى</h1>
        </div>

        {phase === "intro" ? (
          <Card className="mt-6 text-center">
            <Mascot size={120} className="mx-auto animate-floaty" />
            <h2 className="mt-2 text-2xl font-extrabold">هل تعرف بعض الإسبانية؟ 🧪</h2>
            <p className="mt-2 text-muted">
              أجب عن {qs.length} سؤالاً متدرج الصعوبة. كلما أجبت أكثر، فُتحت لك وحدات أكثر دون
              الحاجة لإكمال ما قبلها. لا يوجد رسوب — أسوأ نتيجة هي أن تبدأ من الوحدة الأولى.
            </p>
            <Btn size="lg" className="mt-5 w-full" onClick={() => setPhase("quiz")}>
              ابدأ الاختبار
            </Btn>
          </Card>
        ) : null}

        {phase === "quiz" ? (
          <div className="mt-4">
            <Progress value={((pos + (checked ? 1 : 0)) / qs.length) * 100} className="h-3" />
            <div className="mt-2 text-center text-xs font-bold text-muted">
              سؤال {pos + 1} من {qs.length}
            </div>
            <Card className="mt-3 text-center">
              <div className="text-sm font-bold text-muted">ما معنى هذه الجملة؟</div>
              <Es className="mt-2 text-2xl font-extrabold">{q.es}</Es>
            </Card>
            <div className="mt-4 grid gap-2.5">
              {q.options.map((o, i) => {
                const isSel = choice === i;
                const cls = checked
                  ? o === q.answer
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
                    }}
                    className={cn("btn3d rounded-2xl px-4 py-3 text-start font-bold", cls)}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
            {checked ? (
              <Btn
                size="lg"
                variant={q.options[choice ?? -1] === q.answer ? "mint" : "coral"}
                className="mt-4 w-full"
                onClick={() => {
                  const nextCorrect = correct;
                  if (pos + 1 >= qs.length) {
                    void finish(nextCorrect);
                    return;
                  }
                  setPos((p) => p + 1);
                  setChoice(null);
                  setChecked(false);
                }}
              >
                {pos + 1 >= qs.length ? "عرض النتيجة" : "متابعة"}
              </Btn>
            ) : (
              <Btn
                size="lg"
                className="mt-4 w-full"
                disabled={choice === null}
                onClick={() => {
                  const ok = choice !== null && q.options[choice] === q.answer;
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
          <Card className="mt-6 text-center">
            <Mascot mood="cheer" size={130} className="mx-auto animate-floaty" />
            <h2 className="mt-2 text-2xl font-extrabold">انتهى الاختبار 🎉</h2>
            <p className="mt-1 text-muted">
              أجبت {correct} من {qs.length} بشكل صحيح
            </p>
            <div className="mt-3 rounded-2xl bg-brand-soft p-3 font-extrabold text-brand-ink">
              {level >= 7
                ? "رائع! كل الوحدات مفتوحة لك الآن."
                : `الوحدات المفتوحة لك الآن: من 1 إلى ${level}`}
            </div>
            <Btn size="lg" className="mt-5 w-full" onClick={() => go("path")}>
              ابدأ التعلّم
            </Btn>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
