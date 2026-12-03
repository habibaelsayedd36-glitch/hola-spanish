"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Lock, Sparkles, Trophy } from "lucide-react";
import { useApp, type View } from "./AppShell";
import {
  EXAM_PASS_MARK,
  GRAMMAR_BY_ID,
  LESSON_GRAMMAR,
  LESSON_BY_ID,
  UNITS,
  isUnitUnlocked,
} from "@/lib/content";
import { UNIT_COLORS } from "@/lib/colors";
import {
  dismissOnboard,
  getOnboardDismissed,
  getServerOnboardDismissed,
  subscribeOnboard,
} from "@/lib/onboard";
import type { Lesson } from "@/lib/types";
import {
  AudioBtn,
  Btn,
  Card,
  Chip,
  Es,
  Modal,
  ModalHeader,
  Progress,
  RichText,
  SectionTitle,
  cn,
} from "./ui";
import { Mascot } from "./Mascot";

const GOALS = [10, 20, 30, 50];
const OFFSETS = [0, 56, 0, -56];
const AVATARS = ["🦜", "🧑‍🎓", "👩‍🎓", "🧔", "👩", "🧑", "🦊", "🐱", "🦁", "🐼", "🦄", "🌟"];

const EXPLORE: { view: View; icon: string; title: string; desc: string; tone: string }[] = [
  { view: "grammar", icon: "📐", title: "القواعد", desc: "35 موضوعاً مع اختبار لكل قاعدة", tone: "bg-plum-soft text-plum-ink" },
  { view: "verbs", icon: "🔁", title: "مدرّب الأفعال", desc: "صرّف 48 فعلاً في 7 أزمنة", tone: "bg-brand-soft text-brand-ink" },
  { view: "stories", icon: "📖", title: "القصص", desc: "قصص قصيرة بترجمة فورية", tone: "bg-mint-soft text-mint-ink" },
  { view: "writing", icon: "✍️", title: "الكتابة", desc: "اكتب فقرة واحصل على تقييم", tone: "bg-rose-soft text-rose-ink" },
  { view: "chat", icon: "💬", title: "المحادثة", desc: "تدرّب على مواقف من الحياة", tone: "bg-ocean-soft text-ocean-ink" },
  { view: "dictionary", icon: "🔤", title: "القاموس", desc: "ابحث واحفظ كلماتك المفضلة", tone: "bg-sun-soft text-sun-ink" },
  { view: "variants", icon: "🌎", title: "اللهجات", desc: "إسبانيا أم أمريكا اللاتينية؟", tone: "bg-teal-soft text-teal-ink" },
  { view: "leaderboard", icon: "🏆", title: "المتصدرون", desc: "نافس المتعلمين هذا الأسبوع", tone: "bg-tango-soft text-tango-ink" },
  { view: "placement", icon: "🧪", title: "تحديد المستوى", desc: "افتح وحدات متقدمة دفعة واحدة", tone: "bg-indigo-soft text-indigo-ink" },
  { view: "plan", icon: "🎯", title: "خطتي الشخصية", desc: "مهام يومية حسب مستواك ونقاط ضعفك", tone: "bg-mint-soft text-mint-ink" },
];

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "صباح الخير" : "مساء الخير";
}

export default function PathView() {
  const { state, day, go, startLesson, api, toast } = useApp();
  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const [guide, setGuide] = useState<string | null>(null);
  const [examUnit, setExamUnit] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(state.profile.avatar);
  const [goal, setGoal] = useState(state.profile.dailyGoal);
  const [obStep, setObStep] = useState(0);
  const [obOpen, setObOpen] = useState(true);
  const obDismissed = useSyncExternalStore(
    subscribeOnboard,
    getOnboardDismissed,
    getServerOnboardDismissed,
  );
  const [saving, setSaving] = useState(false);

  const p = state.profile;
  const isNew = p.name === "متعلم" && Object.keys(state.lessons).length === 0;
  const goalPct = (state.todayXp / p.dailyGoal) * 100;
  const due = state.dueKeys.length;

  let nextLesson: Lesson | null = null;
  for (let i = 0; i < UNITS.length; i++) {
    if (!isUnitUnlocked(i, state.lessons, p.placementLevel)) break;
    const l = UNITS[i].lessons.find((x) => !state.lessons[x.id]);
    if (l) {
      nextLesson = l;
      break;
    }
  }

  const saveProfile = async (patch: Record<string, unknown>, msg: string) => {
    setSaving(true);
    try {
      await api("/api/me", { ...patch, day }, "PATCH");
      toast(msg, "ok");
      return true;
    } catch (e) {
      toast((e as Error).message, "err");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const lesson = openLesson ? LESSON_BY_ID[openLesson] : null;
  const lessonDone = lesson ? !!state.lessons[lesson.id] : false;
  const grammarId = lesson ? LESSON_GRAMMAR[lesson.id] : undefined;
  const guideUnit = guide ? UNITS.find((u) => u.id === guide) : null;
  const exam = examUnit ? UNITS.find((u) => u.id === examUnit) : null;

  return (
    <div>
      {/* البطاقة الرئيسية */}
      <Card className="relative overflow-hidden">
        <div className="flex items-center gap-3 sm:gap-4">
          <Mascot
            mood={goalPct >= 100 ? "cheer" : "idle"}
            size={84}
            className="shrink-0 animate-floaty"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-muted">
              {greeting()}
              {p.name !== "متعلم" ? ` يا ${p.name}` : ""} 👋
            </div>
            <h1 className="text-lg font-extrabold leading-snug sm:text-2xl">
              {nextLesson
                ? `يلا نكمّل: ${nextLesson.title}`
                : "أنهيت كل الدروس المتاحة! راجع ما تحب 🎉"}
            </h1>
            <div className="mt-2 flex items-center gap-2">
              <Progress value={goalPct} className="h-3" />
              <span className="shrink-0 text-xs font-extrabold text-mint-ink" dir="ltr">
                {state.todayXp}/{p.dailyGoal} XP
              </span>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {nextLesson ? (
            <Btn onClick={() => startLesson(nextLesson.id)}>ابدأ الدرس</Btn>
          ) : null}
          {due > 0 ? (
            <Btn variant="soft" onClick={() => go("review")}>
              راجع {due} بطاقة
            </Btn>
          ) : null}
          {goalPct >= 100 ? (
            <span className="flex items-center gap-1 rounded-2xl bg-mint-soft px-3 py-1.5 text-sm font-extrabold text-mint-ink">
              <Sparkles size={16} /> حققت هدف اليوم
            </span>
          ) : null}
        </div>
      </Card>

      {/* التحدي اليومي */}
      <Card className="mt-4 border-tango/30 bg-tango-soft/40">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-tango text-2xl text-white">🏆</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold">تحدي اليوم</h2>
              <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-extrabold text-tango-ink">+15 XP · +2 💎</span>
            </div>
            <p className="mt-1 text-sm text-muted">
              {state.dailyChallengeDone
                ? "أحسنت! أنهيت تحدي اليوم واستلمت مكافأتك."
                : state.dailyLessonDone
                  ? "أنهيت درسًا اليوم — استلم مكافأة التحدي."
                  : "أكمل درسًا واحدًا اليوم وافتح مكافأتك الخاصة."}
            </p>
            {state.dailyChallengeDone ? (
              <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-mint-soft px-3 py-1.5 text-sm font-extrabold text-mint-ink">✓ اكتمل تحدي اليوم</div>
            ) : state.dailyLessonDone ? (
              <Btn className="mt-3" onClick={() => void api("/api/challenge", { day }).then(() => toast("استلمت 15 XP وجوهرتين! 🎉", "ok")).catch((e: Error) => toast(e.message, "err"))}>
                استلم المكافأة
              </Btn>
            ) : nextLesson ? (
              <Btn className="mt-3" onClick={() => startLesson(nextLesson.id)}>ابدأ درس اليوم</Btn>
            ) : (
              <Btn className="mt-3" onClick={() => go("review")}>ابدأ المراجعة</Btn>
            )}
          </div>
        </div>
      </Card>

      {/* اقتراح القواعد */}
      {Object.keys(state.grammar).length === 0 ? (
        <button
          type="button"
          onClick={() => go("grammar")}
          className="card mt-4 flex w-full items-center gap-3 border-plum/30 bg-plum-soft/50 p-4 text-start transition hover:-translate-y-0.5"
        >
          <span className="text-3xl">📐</span>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold">جديد: قسم القواعد</div>
            <div className="text-sm text-muted">
              35 موضوعاً مشروحاً بالعربية مع جداول وأمثلة واختبار لكل قاعدة
            </div>
          </div>
          <ArrowLeft size={20} className="shrink-0 text-muted" />
        </button>
      ) : null}

      {/* الوحدات */}
      {UNITS.map((unit, i) => {
        const unlocked = isUnitUnlocked(i, state.lessons, p.placementLevel);
        const color = UNIT_COLORS[unit.color];
        const doneCount = unit.lessons.filter((l) => state.lessons[l.id]).length;
        const currentId = unlocked ? unit.lessons.find((l) => !state.lessons[l.id])?.id : null;
        const ex = state.exams[unit.id];
        return (
          <section key={unit.id} className="mt-8">
            <div
              className={cn(
                "rounded-3xl border-b-4 p-4",
                unlocked
                  ? cn(color.bg, color.border, color.on)
                  : "border-locked-dark bg-locked text-white",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold opacity-90">
                    الوحدة {i + 1} · المستوى {unit.level}
                  </div>
                  <h2 className="text-xl font-extrabold sm:text-2xl">{unit.title}</h2>
                  <p className="text-sm opacity-95">{unit.subtitle}</p>
                </div>
                <div className="text-4xl">{unit.icon}</div>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Progress
                  value={(doneCount / unit.lessons.length) * 100}
                  color="bg-white"
                  className="h-2.5 bg-black/15"
                />
                <span className="shrink-0 text-xs font-extrabold">
                  {doneCount}/{unit.lessons.length}
                </span>
                <button
                  type="button"
                  onClick={() => setGuide(unit.id)}
                  className="shrink-0 rounded-full bg-white/25 px-3 py-1 text-xs font-extrabold hover:bg-white/35"
                >
                  📖 القواعد
                </button>
              </div>
              {!unlocked ? (
                <div className="mt-2 flex items-center gap-1.5 text-xs font-bold">
                  <Lock size={14} /> أكمل الوحدة السابقة أو اجتز اختبارها
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex flex-col items-center gap-6">
              {unit.lessons.map((l, j) => {
                const done = !!state.lessons[l.id];
                const status = !unlocked
                  ? "locked"
                  : done
                    ? "done"
                    : l.id === currentId
                      ? "current"
                      : "todo";
                return (
                  <div
                    key={l.id}
                    className="flex flex-col items-center"
                    style={{ transform: `translateX(${OFFSETS[j % OFFSETS.length]}px)` }}
                  >
                    <div className="relative">
                      {status === "current" ? (
                        <span className="animate-ring absolute inset-0 rounded-full bg-brand" />
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          if (status === "locked") {
                            toast("هذا الدرس مقفل. أكمل الوحدة السابقة أو اجتز اختبارها.", "info", "🔒");
                            return;
                          }
                          setOpenLesson(l.id);
                        }}
                        aria-label={l.title}
                        className={cn(
                          "relative flex h-20 w-20 items-center justify-center rounded-full border-b-8 text-3xl transition active:translate-y-1",
                          status === "locked"
                            ? "border-locked-dark bg-locked opacity-75 grayscale"
                            : cn(color.bg, color.border, color.on, "hover:brightness-105"),
                        )}
                      >
                        <span>{l.icon}</span>
                      </button>
                      {status === "done" ? (
                        <span className="absolute -top-1 -end-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-sun text-[#2b2540]">
                          <Check size={16} strokeWidth={3.5} />
                        </span>
                      ) : null}
                      {status === "locked" ? (
                        <span className="absolute -top-1 -end-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-locked text-white">
                          <Lock size={14} />
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1.5 max-w-[10rem] text-center text-sm font-bold leading-tight">
                      {l.title}
                    </div>
                    {status === "current" ? (
                      <span className="mt-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-extrabold text-brand-ink">
                        ابدأ
                      </span>
                    ) : null}
                    {status === "done" ? (
                      <span className="text-[11px] font-bold text-muted">
                        أفضل دقة {state.lessons[l.id].bestAccuracy}%
                      </span>
                    ) : null}
                  </div>
                );
              })}

              {/* اختبار الوحدة */}
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  aria-label={`اختبار الوحدة: ${unit.title}`}
                  onClick={() => {
                    if (!unlocked) {
                      toast("أكمل الوحدة السابقة أولاً.", "info", "🔒");
                      return;
                    }
                    setExamUnit(unit.id);
                  }}
                  className={cn(
                    "flex h-16 w-16 items-center justify-center rounded-2xl border-b-8 transition active:translate-y-1",
                    !unlocked
                      ? "border-locked-dark bg-locked text-white opacity-75"
                      : ex?.passed
                        ? "border-sun-dark bg-sun text-[#2b2540]"
                        : cn(color.bg, color.border, color.on, "hover:brightness-105"),
                  )}
                >
                  <Trophy size={28} />
                </button>
                <div className="mt-1.5 text-sm font-bold">اختبار الوحدة</div>
                {ex ? (
                  <span className="text-[11px] font-bold text-muted">
                    أفضل نتيجة {ex.best}%{ex.passed ? " · ناجح ✓" : ""}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-muted">اجتزه لتخطي الوحدة</span>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {/* استكشف */}
      <section className="mt-10">
        <SectionTitle>استكشف أكثر</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-3">
          {EXPLORE.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => go(item.view)}
              className="card flex items-center gap-3 p-4 text-start transition hover:-translate-y-0.5 hover:border-brand/40"
            >
              <span
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl",
                  item.tone,
                )}
              >
                {item.icon}
              </span>
              <span className="min-w-0">
                <span className="block font-extrabold">{item.title}</span>
                <span className="block text-sm text-muted">{item.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* الترحيب */}
      <Modal
        open={isNew && obOpen && !obDismissed}
        onClose={() => {
          setObOpen(false);
          dismissOnboard();
        }}
      >
        {obStep === 0 ? (
          <div className="text-center">
            <Mascot size={110} className="mx-auto animate-floaty" />
            <h2 className="mt-2 text-2xl font-extrabold">أهلاً! أنا لورو 🦜</h2>
            <p className="mt-1 text-sm text-muted">
              سأرافقك في رحلة تعلّم الإسبانية. ما اسمك؟
            </p>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسمك"
              maxLength={24}
              className="mt-3 w-full rounded-2xl border-2 border-sand bg-surface px-3.5 py-2.5 text-center font-bold outline-none focus:border-brand"
            />
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAvatar(a)}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl border-2 text-xl",
                    avatar === a ? "border-brand bg-brand-soft" : "border-sand bg-paper",
                  )}
                >
                  {a}
                </button>
              ))}
            </div>
            <Btn size="lg" className="mt-4 w-full" onClick={() => setObStep(1)}>
              التالي
            </Btn>
            <button
              type="button"
              onClick={() => {
                setObOpen(false);
                dismissOnboard();
              }}
              className="mt-2 text-sm font-bold text-muted underline"
            >
              تخطَّ
            </button>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-extrabold">هدفك اليومي 🎯</h2>
            <p className="mt-1 text-sm text-muted">كم دقيقة تريد أن تدرس كل يوم؟</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <Chip key={g} active={goal === g} onClick={() => setGoal(g)}>
                  {g} XP
                </Chip>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border-2 border-sand bg-paper p-3">
              <div className="font-extrabold">هل تعرف بعض الإسبانية؟</div>
              <p className="mt-1 text-sm text-muted">
                إذا لم تكن مبتدئاً تماماً، خُض اختبار تحديد المستوى لتفتح وحدات متقدمة وتوفّر وقتك.
              </p>
              <Btn
                variant="soft"
                size="sm"
                className="mt-2"
                onClick={() => {
                  setObOpen(false);
                  dismissOnboard();
                  go("placement");
                }}
              >
                🧪 اختبار تحديد المستوى
              </Btn>
            </div>
            <div className="mt-4 flex gap-2">
              <Btn variant="white" className="flex-1" onClick={() => setObStep(0)}>
                رجوع
              </Btn>
              <Btn
                className="flex-1"
                disabled={saving}
                onClick={() => {
                  void saveProfile(
                    { name: name.trim() || "متعلم", avatar, dailyGoal: goal },
                    "تم حفظ ملفك — يلا نبدأ!",
                  ).then((ok) => {
                    if (ok) {
                      setObOpen(false);
                      dismissOnboard();
                    }
                  });
                }}
              >
                {saving ? "جارٍ الحفظ..." : "ابدأ"}
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* بطاقة الدرس */}
      <Modal open={!!lesson} onClose={() => setOpenLesson(null)} maxW="max-w-xl">
        {lesson ? (
          <>
            <ModalHeader title={`${lesson.icon} ${lesson.title}`} onClose={() => setOpenLesson(null)} />
            <div className="space-y-4">
              <div>
                <h4 className="mb-2 text-sm font-extrabold text-muted">الكلمات</h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  {lesson.words.map(([es, ar, g, note], i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 rounded-2xl border-2 border-sand bg-paper px-3 py-2"
                    >
                      <AudioBtn text={es} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Es className="font-extrabold">{es}</Es>
                          {g ? (
                            <span
                              className={cn(
                                "rounded-full px-1.5 text-[10px] font-extrabold",
                                g === "m"
                                  ? "bg-ocean-soft text-ocean-ink"
                                  : "bg-rose-soft text-rose-ink",
                              )}
                            >
                              {g === "m" ? "مذكر" : "مؤنث"}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-sm text-muted">{ar}</div>
                        {note ? <div className="text-[11px] font-bold text-tango-ink">{note}</div> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-extrabold text-muted">جمل الدرس</h4>
                <div className="space-y-2">
                  {lesson.phrases.map(([es, ar], i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 rounded-2xl border-2 border-sand bg-surface px-3 py-2"
                    >
                      <AudioBtn text={es} size="sm" />
                      <div className="min-w-0">
                        <Es className="font-bold">{es}</Es>
                        <div className="text-sm text-muted">{ar}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-brand/25 bg-brand-soft/60 p-3.5">
                <h4 className="font-extrabold text-brand-ink">💡 {lesson.tip.title}</h4>
                <RichText text={lesson.tip.body} className="mt-1 text-sm" />
                {lesson.tip.ex ? (
                  <div className="mt-2.5 space-y-1.5">
                    {lesson.tip.ex.map(([es, ar], i) => (
                      <div key={i} className="flex items-center gap-2 rounded-xl bg-surface px-2.5 py-1.5">
                        <AudioBtn text={es} size="sm" />
                        <div className="min-w-0">
                          <Es className="font-bold">{es}</Es>
                          <div className="text-xs text-muted">{ar}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {grammarId ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpenLesson(null);
                    go("grammar-topic", grammarId);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-plum/30 bg-plum-soft/60 px-3.5 py-2.5 text-start font-extrabold text-plum-ink"
                >
                  <span>📐 القاعدة كاملة: {GRAMMAR_BY_ID[grammarId].title}</span>
                  <ArrowLeft size={18} />
                </button>
              ) : null}

              <Btn
                size="lg"
                className="w-full"
                onClick={() => {
                  const id = lesson.id;
                  setOpenLesson(null);
                  startLesson(id, lessonDone);
                }}
              >
                {lessonDone ? "مراجعة الدرس" : "ابدأ الدرس"}
              </Btn>
            </div>
          </>
        ) : null}
      </Modal>

      {/* اختبار الوحدة */}
      <Modal open={!!exam} onClose={() => setExamUnit(null)}>
        {exam ? (
          <>
            <ModalHeader title={`🏆 اختبار الوحدة: ${exam.title}`} onClose={() => setExamUnit(null)} />
            <p className="text-sm leading-relaxed text-muted">
              يغطي الاختبار كل دروس الوحدة (نحو 20 سؤالاً). تحتاج إلى {EXAM_PASS_MARK}% على الأقل
              للنجاح. عند النجاح تُحتسب دروس الوحدة مكتملة وتُفتح الوحدة التالية.
            </p>
            {state.exams[exam.id] ? (
              <p className="mt-2 text-sm font-extrabold text-brand-ink">
                أفضل نتيجة لك: {state.exams[exam.id].best}%
                {state.exams[exam.id].passed ? " · ناجح ✓" : ""}
              </p>
            ) : null}
            <div className="mt-4 flex gap-2">
              <Btn variant="white" className="flex-1" onClick={() => setExamUnit(null)}>
                لاحقاً
              </Btn>
              <Btn
                className="flex-1"
                onClick={() => {
                  const id = exam.id;
                  setExamUnit(null);
                  startLesson(id, false, true);
                }}
              >
                ابدأ الاختبار
              </Btn>
            </div>
          </>
        ) : null}
      </Modal>

      {/* دليل قواعد الوحدة */}
      <Modal open={!!guideUnit} onClose={() => setGuide(null)} maxW="max-w-xl">
        {guideUnit ? (
          <>
            <ModalHeader title={`📖 قواعد: ${guideUnit.title}`} onClose={() => setGuide(null)} />
            <div className="space-y-4">
              {guideUnit.lessons.map((l) => (
                <div key={l.id} className="rounded-2xl border-2 border-sand bg-paper p-3.5">
                  <h4 className="font-extrabold">
                    {l.icon} {l.title} — <span className="text-brand-ink">{l.tip.title}</span>
                  </h4>
                  <RichText text={l.tip.body} className="mt-1 text-sm" />
                  {l.tip.ex ? (
                    <div className="mt-2 space-y-1.5">
                      {l.tip.ex.map(([es, ar], i) => (
                        <div key={i} className="flex items-center gap-2 rounded-xl bg-surface px-2.5 py-1.5">
                          <AudioBtn text={es} size="sm" />
                          <div className="min-w-0">
                            <Es className="font-bold">{es}</Es>
                            <div className="text-xs text-muted">{ar}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
