"use client";

import { useMemo, useRef, useState } from "react";
import { useApp, PageHeader } from "./AppShell";
import {
  PRONOUNS,
  TENSES,
  TENSE_BY_ID,
  VERBS,
  conjugate,
  type Tense,
  type Verb,
  type VerbTag,
} from "@/lib/content/verbs";
import { answersMatch } from "@/lib/normalize";
import { shuffle } from "@/lib/exercises";
import { sfx, speak } from "@/lib/audio";
import { AudioBtn, Btn, Card, Chip, Es, Progress, cn } from "./ui";
import { Mascot } from "./Mascot";

type Q = {
  verb: Verb;
  tense: Tense;
  pronoun: number;
  answer: string;
  options: string[];
  mode: "type" | "choice";
};

const TAG_LABEL: Record<VerbTag, string> = {
  regular: "منتظم",
  stem: "تغيير الجذر",
  irregular: "غير منتظم",
};

function makeQuestion(pool: Verb[], tenses: Tense[]): Q {
  const verb = pool[Math.floor(Math.random() * pool.length)];
  const tense = tenses[Math.floor(Math.random() * tenses.length)];
  const pronoun = Math.floor(Math.random() * 6);
  const forms = conjugate(verb, tense);
  const answer = forms[pronoun];
  const others = shuffle(forms.filter((_, i) => i !== pronoun)).slice(0, 2);
  const set = new Set([answer, ...others]);
  const otherTense = shuffle(TENSES.map((t) => t.id).filter((t) => t !== tense))[0];
  const cross = conjugate(verb, otherTense)[pronoun];
  if (!set.has(cross)) {
    set.add(cross);
    others.push(cross);
  }
  for (const f of shuffle(forms)) {
    if (others.length >= 3) break;
    if (!set.has(f)) {
      set.add(f);
      others.push(f);
    }
  }
  return {
    verb,
    tense,
    pronoun,
    answer,
    options: shuffle([answer, ...others.slice(0, 3)]),
    mode: Math.random() < 0.6 ? "type" : "choice",
  };
}

export default function VerbView() {
  const { state, day, api, go, toast } = useApp();
  const [tab, setTab] = useState<"drill" | "table">("drill");
  const [tenseSel, setTenseSel] = useState<Tense[]>(["presente", "indefinido"]);
  const [group, setGroup] = useState<"all" | VerbTag>("all");
  const [phase, setPhase] = useState<"home" | "drill" | "done">("home");
  const [qs, setQs] = useState<Q[]>([]);
  const [pos, setPos] = useState(0);
  const [text, setText] = useState("");
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState<{ ok: boolean } | null>(null);
  const [score, setScore] = useState({ correct: 0, wrong: 0 });
  const [xp, setXp] = useState(0);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<Verb>(VERBS[0]);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const pool = useMemo(
    () => (group === "all" ? VERBS : VERBS.filter((v) => v.tag === group)),
    [group],
  );
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return VERBS;
    return VERBS.filter((v) => v.inf.includes(q) || v.ar.includes(q));
  }, [search]);

  const totals = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    for (const v of Object.values(state.verbs)) {
      correct += v.correct;
      wrong += v.wrong;
    }
    return { correct, wrong };
  }, [state.verbs]);

  const toggleTense = (t: Tense) => {
    setTenseSel((prev) =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter((x) => x !== t) : prev) : [...prev, t],
    );
  };

  const start = () => {
    const list = Array.from({ length: 10 }, () => makeQuestion(pool, tenseSel));
    setQs(list);
    setPos(0);
    setText("");
    setChoice(null);
    setChecked(null);
    setScore({ correct: 0, wrong: 0 });
    setPhase("drill");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const q = qs[pos];

  const check = () => {
    if (checked) return;
    const ok =
      q.mode === "type"
        ? answersMatch(text, q.answer)
        : choice !== null && q.options[choice] === q.answer;
    setChecked({ ok });
    sfx(ok ? "correct" : "wrong");
    setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }));
    speak(q.answer);
  };

  const finish = async (finalScore: { correct: number; wrong: number }) => {
    setBusy(true);
    try {
      const res = await api<{ xpGained: number }>("/api/verb", {
        day,
        verb: q.verb.inf,
        tense: q.tense,
        correct: finalScore.correct,
        wrong: finalScore.wrong,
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

  const next = () => {
    if (pos + 1 >= qs.length) {
      void finish(score);
      return;
    }
    setPos((p) => p + 1);
    setText("");
    setChoice(null);
    setChecked(null);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  if (phase === "drill" && q) {
    const tense = TENSE_BY_ID[q.tense];
    const pro = PRONOUNS[q.pronoun];
    const forms = conjugate(q.verb, q.tense);
    const answered = q.mode === "type" ? text.trim().length > 0 : choice !== null;
    return (
      <div className="mx-auto max-w-lg">
        <Progress value={((pos + (checked ? 1 : 0)) / qs.length) * 100} className="h-3" />
        <div className="mt-2 text-center text-xs font-bold text-muted">
          سؤال {pos + 1} من {qs.length} · ✅ {score.correct} · ❌ {score.wrong}
        </div>

        <Card className="mt-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-extrabold text-brand-ink">
              {tense.ar}
            </span>
            <span className="rounded-full bg-sun-soft px-3 py-1 text-sm font-extrabold text-sun-ink">
              <Es>{pro.es}</Es> · {pro.ar}
            </span>
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <AudioBtn text={q.verb.inf} />
            <Es className="text-3xl font-extrabold">{q.verb.inf}</Es>
          </div>
          <div className="mt-1 font-bold text-muted">{q.verb.ar}</div>
          <div className="mt-2 text-sm font-bold text-muted">ما التصريف الصحيح؟</div>

          {q.mode === "type" ? (
            <input
              ref={inputRef}
              dir="ltr"
              lang="es"
              disabled={!!checked}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (checked) next();
                  else if (answered) check();
                }
              }}
              placeholder="Escribe la conjugación..."
              autoComplete="off"
              spellCheck={false}
              className={cn(
                "mt-4 w-full rounded-2xl border-2 px-4 py-3 text-center font-es text-lg font-bold outline-none",
                checked
                  ? checked.ok
                    ? "border-mint bg-mint-soft"
                    : "border-coral bg-coral-soft"
                  : "border-sand bg-paper focus:border-brand",
              )}
            />
          ) : (
            <div dir="ltr" className="mt-4 grid grid-cols-2 gap-2.5">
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
                    disabled={!!checked}
                    onClick={() => {
                      sfx("click");
                      setChoice(i);
                    }}
                    className={cn("btn3d rounded-2xl px-3 py-3 font-es text-lg", cls)}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {checked ? (
          <Card
            className={cn(
              "mt-3",
              checked.ok ? "border-mint bg-mint-soft" : "border-coral bg-coral-soft",
            )}
          >
            <div
              className={cn(
                "text-lg font-extrabold",
                checked.ok ? "text-mint-ink" : "text-coral-ink",
              )}
            >
              {checked.ok ? "صحيح! 🎉" : "التصريف الصحيح:"}{" "}
              <Es className="text-xl">{q.answer}</Es>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {forms.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => speak(f)}
                  className={cn(
                    "rounded-xl border-2 px-2 py-1.5 text-start",
                    i === q.pronoun
                      ? "border-brand bg-surface font-extrabold"
                      : "border-sand/80 bg-surface/70",
                  )}
                >
                  <div className="font-es text-[11px] font-bold text-muted" dir="ltr">
                    {PRONOUNS[i].es}
                  </div>
                  <Es className="font-bold">{f}</Es>
                </button>
              ))}
            </div>
            {q.verb.note ? (
              <p className="mt-2 text-xs font-bold text-muted">💡 {q.verb.note}</p>
            ) : null}
            <Btn
              size="lg"
              variant={checked.ok ? "mint" : "coral"}
              className="mt-3 w-full"
              disabled={busy}
              onClick={next}
            >
              {busy ? "جارٍ الحفظ..." : pos + 1 >= qs.length ? "إنهاء" : "متابعة"}
            </Btn>
          </Card>
        ) : (
          <Btn size="lg" className="mt-4 w-full" disabled={!answered} onClick={check}>
            تحقّق
          </Btn>
        )}

        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setPhase("home")}
            className="text-sm font-bold text-muted underline"
          >
            إنهاء التدريب
          </button>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="mx-auto max-w-lg text-center">
        <Mascot mood="cheer" size={140} className="mx-auto animate-floaty" />
        <h2 className="mt-2 text-2xl font-extrabold">انتهى التدريب 🎉</h2>
        <p className="mt-1 text-muted">
          أجبت {score.correct} من {qs.length} بشكل صحيح · +{xp} XP
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Btn size="lg" className="flex-1" onClick={start}>
            تدريب جديد
          </Btn>
          <Btn size="lg" variant="white" className="flex-1" onClick={() => setPhase("home")}>
            رجوع
          </Btn>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="مدرّب الأفعال"
        subtitle="التصريف هو مفتاح الإسبانية — تدرّب عليه حتى يصبح تلقائياً"
        icon={<span className="text-3xl">🔁</span>}
      />

      <div className="mb-4 flex gap-2">
        <Chip active={tab === "drill"} onClick={() => setTab("drill")}>
          تدريب
        </Chip>
        <Chip active={tab === "table"} onClick={() => setTab("table")}>
          جدول التصريف
        </Chip>
      </div>

      {tab === "drill" ? (
        <div className="space-y-4">
          <Card>
            <h3 className="font-extrabold">اختر الأزمنة</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {TENSES.map((t) => (
                <Chip key={t.id} active={tenseSel.includes(t.id)} onClick={() => toggleTense(t.id)}>
                  {t.ar}
                </Chip>
              ))}
            </div>
            <h3 className="mt-4 font-extrabold">اختر مجموعة الأفعال</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ["all", "كل الأفعال"],
                  ["regular", "منتظمة"],
                  ["stem", "تغيير الجذر"],
                  ["irregular", "غير منتظمة"],
                ] as const
              ).map(([id, label]) => (
                <Chip key={id} active={group === id} onClick={() => setGroup(id)}>
                  {label}
                </Chip>
              ))}
            </div>
            <Btn size="lg" className="mt-5 w-full" onClick={start}>
              ابدأ (10 أسئلة)
            </Btn>
          </Card>

          <Card>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-paper p-3">
                <div className="text-2xl font-extrabold text-brand-ink">{VERBS.length}</div>
                <div className="text-xs font-bold text-muted">فعل</div>
              </div>
              <div className="rounded-2xl bg-paper p-3">
                <div className="text-2xl font-extrabold text-mint-ink">{totals.correct}</div>
                <div className="text-xs font-bold text-muted">إجابة صحيحة</div>
              </div>
              <div className="rounded-2xl bg-paper p-3">
                <div className="text-2xl font-extrabold text-coral-ink">{totals.wrong}</div>
                <div className="text-xs font-bold text-muted">خطأ</div>
              </div>
            </div>
            {totals.correct + totals.wrong > 0 ? (
              <p className="mt-3 text-center text-sm font-bold text-muted">
                دقتك الإجمالية:{" "}
                <span className="text-ink">
                  {Math.round((totals.correct / (totals.correct + totals.wrong)) * 100)}%
                </span>
              </p>
            ) : null}
          </Card>
        </div>
      ) : (
        <div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن فعل..."
            className="w-full rounded-2xl border-2 border-sand bg-surface px-4 py-2.5 font-bold outline-none focus:border-brand"
          />
          <div className="mt-3 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
            {filtered.map((v) => {
              const stats = TENSES.map((t) => state.verbs[`${v.inf}:${t.id}`]).filter(Boolean);
              const c = stats.reduce((a, b) => a + b.correct, 0);
              const w = stats.reduce((a, b) => a + b.wrong, 0);
              const good = c + w > 0 && c / (c + w) >= 0.8;
              return (
                <button
                  key={v.inf}
                  type="button"
                  onClick={() => setSelected(v)}
                  className={cn(
                    "rounded-full border-2 px-3 py-1 font-es text-sm font-bold transition",
                    selected.inf === v.inf
                      ? "border-brand bg-brand text-white"
                      : "border-sand bg-surface hover:border-brand/40",
                  )}
                >
                  {good ? "⭐ " : ""}
                  {v.inf}
                </button>
              );
            })}
          </div>

          <Card className="mt-4">
            <div className="flex items-center gap-3">
              <AudioBtn text={selected.inf} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Es className="text-2xl font-extrabold">{selected.inf}</Es>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-extrabold",
                      selected.tag === "regular"
                        ? "bg-mint-soft text-mint-ink"
                        : selected.tag === "stem"
                          ? "bg-sun-soft text-sun-ink"
                          : "bg-coral-soft text-coral-ink",
                    )}
                  >
                    {TAG_LABEL[selected.tag]}
                  </span>
                </div>
                <div className="font-bold text-muted">{selected.ar}</div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-paper px-3 py-2">
              <AudioBtn text={selected.ex[0]} size="sm" />
              <div className="min-w-0">
                <Es className="font-bold">{selected.ex[0]}</Es>
                <div className="text-sm text-muted">{selected.ex[1]}</div>
              </div>
            </div>
            {selected.note ? (
              <p className="mt-2 text-sm font-bold text-tango-ink">💡 {selected.note}</p>
            ) : null}
          </Card>

          <div className="mt-4 space-y-3">
            {TENSES.map((t) => {
              const forms = conjugate(selected, t.id);
              const st = state.verbs[`${selected.inf}:${t.id}`];
              return (
                <Card key={t.id}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-extrabold">{t.ar}</span>{" "}
                      <Es className="ms-1.5 text-sm font-bold text-muted">{t.es}</Es>
                    </div>
                    {st ? (
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-extrabold text-brand-ink">
                        ✅ {st.correct} · ❌ {st.wrong}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {forms.map((f, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => speak(f)}
                        className="rounded-xl border-2 border-sand bg-paper px-2.5 py-1.5 text-start hover:border-brand/40"
                      >
                        <div className="font-es text-[11px] font-bold text-muted" dir="ltr">
                          {PRONOUNS[i].es}
                        </div>
                        <Es className="font-extrabold">{f}</Es>
                      </button>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>

          <Btn variant="white" className="w-full" onClick={() => go("path")}>
            العودة إلى المسار
          </Btn>
        </div>
      )}
    </div>
  );
}
