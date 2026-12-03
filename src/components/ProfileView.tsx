"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { Check, Lock } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { ACHIEVEMENTS } from "@/lib/content/achievements";
import { weekdayName } from "@/lib/dates";
import { CEFR_LEVELS, GRAMMAR, GRAMMAR_BY_ID, ITEM_BY_KEY, UNITS } from "@/lib/content";
import type { Skill } from "@/lib/types";
import { CHARACTERS, SCENES_BY_LEVEL } from "@/lib/content/characters";
import { Btn, Card, Chip, Es, Progress, SectionTitle, cn } from "./ui";

const AVATARS = ["🦜", "🧑‍🎓", "👩‍🎓", "🧔", "👩", "🧑", "🦊", "🐱", "🦁", "🐼", "🦄", "🌟"];
const GOALS = [10, 20, 30, 50];

function Toggle({
  label,
  desc,
  on,
  onChange,
}: {
  label: string;
  desc: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-3 rounded-2xl bg-paper px-3.5 py-3 text-start"
    >
      <div>
        <div className="font-extrabold">{label}</div>
        <div className="text-sm text-muted">{desc}</div>
      </div>
      <span
        className={cn(
          "flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition",
          on ? "bg-mint" : "bg-sand",
        )}
      >
        <span
          className={cn(
            "h-6 w-6 rounded-full bg-surface shadow transition-transform",
            on ? "-translate-x-6" : "translate-x-0",
          )}
        />
      </span>
    </button>
  );
}

export default function ProfileView() {
  const { state, day, api, go, toast, settings, updateSettings, theme, toggleTheme } = useApp();
  const router = useRouter();
  const p = state.profile;
  const [name, setName] = useState(p.name);
  const [avatar, setAvatar] = useState(p.avatar);
  const [busy, setBusy] = useState(false);

  const lessonsDone = Object.keys(state.lessons).length;
  const avgAcc = lessonsDone
    ? Math.round(
        Object.values(state.lessons).reduce((a, l) => a + l.bestAccuracy, 0) / lessonsDone,
      )
    : 0;
  const maxXp = Math.max(10, ...state.weekXp.map((d) => d.xp));

  const unitDone = (id: string) => {
    const u = UNITS.find((x) => x.id === id);
    return !!u && u.lessons.every((l) => state.lessons[l.id]);
  };
  const cefr = (() => {
    const cur = CEFR_LEVELS.find((lv) => !lv.units.every(unitDone));
    if (!cur) {
      return { level: "B2+", label: "أتممت كل مستويات المسار", note: "راجع ما تحب واقرأ القصص", pct: 100 };
    }
    const total = cur.units.reduce((a, id) => a + (UNITS.find((x) => x.id === id)?.lessons.length ?? 0), 0);
    const done = cur.units.reduce(
      (a, id) => a + (UNITS.find((x) => x.id === id)?.lessons.filter((l) => state.lessons[l.id]).length ?? 0),
      0,
    );
    return {
      level: cur.level,
      label: `المستوى ${cur.level} — ${cur.label}`,
      note: `أنجزت ${done} من ${total} درساً في هذا المستوى`,
      pct: total ? (done / total) * 100 : 0,
    };
  })();

  const SKILLS: { id: Skill; label: string; icon: string; extra: string }[] = [
    { id: "vocabulary", label: "المفردات", icon: "🗣️", extra: `${state.learnedCount} / ${Object.keys(ITEM_BY_KEY).length} كلمة` },
    { id: "grammar", label: "القواعد", icon: "📐", extra: `${GRAMMAR.filter((g) => (state.grammar[g.id] ?? 0) >= 75).length} / ${GRAMMAR.length} موضوع` },
    { id: "verbs", label: "الأفعال", icon: "🔁", extra: `${Object.values(state.verbs).reduce((a, v) => a + v.correct, 0)} إجابة صحيحة` },
    { id: "listening", label: "الاستماع", icon: "🎧", extra: "" },
    { id: "speaking", label: "النطق والمحادثة", icon: "🎙️", extra: "" },
    { id: "reading", label: "القراءة", icon: "📖", extra: `${Object.keys(state.stories).length} / 5 قصص` },
    { id: "writing", label: "الكتابة", icon: "✍️", extra: `${Object.keys(state.writing).length} / 6 مواضيع` },
  ];
  const weakGrammar = Object.entries(state.grammar)
    .filter(([id, score]) => score < 75 && GRAMMAR_BY_ID[id])
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3);
  const weakVerbs = Object.entries(state.verbs)
    .map(([k, v]) => ({ k, acc: v.correct / Math.max(1, v.correct + v.wrong) }))
    .filter((v) => v.acc < 0.7)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 3);
  const fmtDuration = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.round((sec % 3600) / 60);
    return h > 0 ? `${h} س و${m} د` : `${m} دقيقة`;
  };

  const save = async (patch: Record<string, unknown>, msg: string) => {
    setBusy(true);
    try {
      await api("/api/me", { ...patch, day }, "PATCH");
      toast(msg, "ok");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(false);
    }
  };

  const buyFreeze = async () => {
    setBusy(true);
    try {
      await api("/api/shop", { item: "freeze", day });
      toast("اشتريت تجميد السلسلة 🧊", "ok");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(false);
    }
  };

  const stats = [
    { label: "مجموع النقاط", value: p.xp, icon: "⚡" },
    { label: "السلسلة الحالية", value: `${p.streak} يوم`, icon: "🔥" },
    { label: "أطول سلسلة", value: `${p.longestStreak} يوم`, icon: "🏅" },
    { label: "كلمات وجمل", value: state.learnedCount, icon: "🗣️" },
    { label: "دروس مكتملة", value: lessonsDone, icon: "📚" },
    { label: "متوسط الدقة", value: `${avgAcc}%`, icon: "🎯" },
    { label: "شخصيات", value: `${Object.keys(state.characters).length} / ${CHARACTERS.length}`, icon: "🧑‍🤝‍🧑" },
    { label: "مهام المحادثة", value: `${Object.values(state.characters).reduce((a, c) => a + Object.values(c.scenes).filter((v) => v > 0).length, 0)} / ${SCENES_BY_LEVEL.length}`, icon: "🎭" },
    { label: "رسائل المحادثة", value: state.chatTurns, icon: "💬" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="حسابي"
        subtitle="إحصاءاتك، إنجازاتك، وإعداداتك"
        icon={<span className="text-3xl">{p.avatar}</span>}
      />

      <button
        type="button"
        onClick={async () => {
          setBusy(true);
          try {
            await authClient.signOut();
            window.localStorage.removeItem("hola_state_cache");
            router.replace("/auth/sign-in");
            router.refresh();
          } catch {
            toast("تعذّر تسجيل الخروج، حاول مرة أخرى", "err");
          } finally {
            setBusy(false);
          }
        }}
        disabled={busy}
        className="w-full rounded-2xl border-2 border-coral/40 bg-surface px-4 py-3 font-extrabold text-coral-ink disabled:opacity-60"
      >
        تسجيل الخروج
      </button>

      <Card>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAvatar(a)}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-2xl border-2 text-2xl transition",
                avatar === a ? "border-brand bg-brand-soft" : "border-sand bg-paper",
              )}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            placeholder="اسمك"
            className="flex-1 rounded-2xl border-2 border-sand bg-surface px-3.5 py-2.5 font-bold outline-none focus:border-brand"
          />
          <Btn
            disabled={busy}
            onClick={() => void save({ name: name.trim() || "متعلم", avatar }, "تم حفظ ملفك")}
          >
            حفظ
          </Btn>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} className="text-center">
            <div className="text-2xl">{s.icon}</div>
            <div className="mt-1 text-2xl font-extrabold">{s.value}</div>
            <div className="text-xs font-bold text-muted">{s.label}</div>
          </Card>
        ))}
      </div>

      <section className="mt-6">
        <SectionTitle>تقرير التقدم</SectionTitle>
        <Card className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-3xl bg-brand text-white">
              <span className="text-2xl font-extrabold leading-none">{cefr.level}</span>
              <span className="mt-1 text-[10px] font-bold">مستواك</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-extrabold">{cefr.label}</div>
              <div className="text-sm text-muted">{cefr.note}</div>
              <Progress value={cefr.pct} className="mt-2 h-2.5" color="bg-brand" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {SKILLS.map((sk) => {
              const st = state.skills[sk.id];
              const total = st ? st.correct + st.wrong : 0;
              const acc = total ? Math.round((st.correct / total) * 100) : null;
              return (
                <div key={sk.id} className="rounded-2xl bg-paper p-3">
                  <div className="flex items-center justify-between gap-2 text-sm font-extrabold">
                    <span>
                      {sk.icon} {sk.label}
                    </span>
                    <span className={cn(acc === null ? "text-muted" : acc >= 75 ? "text-mint-ink" : "text-coral-ink")}>
                      {acc === null ? "—" : `${acc}%`}
                    </span>
                  </div>
                  <Progress
                    value={acc ?? 0}
                    className="mt-1.5 h-2"
                    color={acc !== null && acc < 75 ? "bg-coral" : "bg-mint"}
                  />
                  <div className="mt-1 text-[11px] font-bold text-muted">
                    {sk.extra || (total ? `${st.correct} صحيحة من ${total}` : "لم تبدأ بعد")}
                  </div>
                </div>
              );
            })}
          </div>

          {weakGrammar.length || weakVerbs.length ? (
            <div className="rounded-2xl border-2 border-coral/30 bg-coral-soft/60 p-3">
              <div className="font-extrabold text-coral-ink">🎯 نقاط تحتاج تركيزاً</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {weakGrammar.map(([id, score]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => go("grammar-topic", id)}
                    className="rounded-full bg-surface px-3 py-1 text-sm font-bold"
                  >
                    📐 {GRAMMAR_BY_ID[id].title} · {score}%
                  </button>
                ))}
                {weakVerbs.map((v) => (
                  <button
                    key={v.k}
                    type="button"
                    onClick={() => go("verbs")}
                    className="rounded-full bg-surface px-3 py-1 text-sm font-bold"
                  >
                    🔁 <Es>{v.k.split(":")[0]}</Es> · {Math.round(v.acc * 100)}%
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-muted">
            <span>⏱️ وقت الدراسة الإجمالي: {fmtDuration(p.studySeconds)}</span>
            <button
              type="button"
              onClick={() => window.print()}
              className="underline hover:text-ink"
            >
              🖨️ طباعة التقرير
            </button>
          </div>
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>نشاط الأسبوع</SectionTitle>
        <Card>
          <div className="flex h-40 items-end justify-between gap-2">
            {state.weekXp.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] font-extrabold text-muted">{d.xp}</span>
                <div className="flex h-24 w-full items-end rounded-xl bg-paper">
                  <div
                    className={cn(
                      "w-full rounded-xl transition-all",
                      d.day === day ? "bg-brand" : "bg-brand/35",
                    )}
                    style={{ height: `${Math.max(6, (d.xp / maxXp) * 100)}%` }}
                  />
                </div>
                <span
                  className={cn(
                    "text-[11px] font-bold",
                    d.day === day ? "text-brand-ink" : "text-muted",
                  )}
                >
                  {weekdayName(d.day)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section>
        <SectionTitle>الهدف اليومي</SectionTitle>
        <Card className="flex flex-wrap items-center gap-2">
          {GOALS.map((g) => (
            <Chip
              key={g}
              active={p.dailyGoal === g}
              onClick={() => void save({ dailyGoal: g }, "تم تحديث الهدف اليومي")}
            >
              {g} XP
            </Chip>
          ))}
          <span className="ms-auto text-sm font-bold text-muted">اليوم: {state.todayXp} XP</span>
        </Card>
      </section>

      <section>
        <SectionTitle>الإعدادات</SectionTitle>
        <Card className="space-y-2">
          <Toggle
            label="المؤثرات الصوتية"
            desc="أصوات الإجابة الصحيحة والخاطئة"
            on={settings.sfx}
            onChange={(v) => updateSettings({ ...settings, sfx: v })}
          />
          <Toggle
            label="النطق التلقائي"
            desc="سماع الجمل الإسبانية أثناء الدروس"
            on={settings.voice}
            onChange={(v) => updateSettings({ ...settings, voice: v })}
          />
          <Toggle
            label="نطق بطيء"
            desc="إبطاء سرعة النطق لفهم أوضح"
            on={settings.slow}
            onChange={(v) => updateSettings({ ...settings, slow: v })}
          />
          <Toggle
            label="المظهر الليلي"
            desc="ألوان داكنة مريحة للعين"
            on={theme === "dark"}
            onChange={() => toggleTheme()}
          />
          <div className="rounded-2xl bg-paper px-3.5 py-3">
            <div className="font-extrabold">اللهجة</div>
            <div className="text-sm text-muted">تؤثر على صوت النطق</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ["es", "🇪🇸 إسبانيا"],
                  ["latam", "🌎 أمريكا اللاتينية"],
                ] as const
              ).map(([id, label]) => (
                <Chip
                  key={id}
                  active={p.variant === id}
                  onClick={() => void save({ variant: id }, "تم تحديث اللهجة")}
                >
                  {label}
                </Chip>
              ))}
            </div>
          </div>
        </Card>
      </section>

      <section>
        <SectionTitle>المتجر</SectionTitle>
        <Card className="flex items-center gap-3">
          <span className="text-3xl">🧊</span>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold">تجميد السلسلة</div>
            <div className="text-sm text-muted">
              يحمي سلسلتك إذا غبت يوماً واحداً. لديك الآن: {p.streakFreezes}
            </div>
          </div>
          <Btn variant="ocean" size="sm" disabled={busy} onClick={() => void buyFreeze()}>
            40 💎
          </Btn>
        </Card>
      </section>

      <section>
        <SectionTitle>
          الإنجازات ({state.achievements.length}/{ACHIEVEMENTS.length})
        </SectionTitle>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ACHIEVEMENTS.map((a) => {
            const on = state.achievements.includes(a.id);
            return (
              <div
                key={a.id}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border-2 p-3",
                  on ? "border-sun-dark bg-sun-soft" : "border-sand bg-surface opacity-70",
                )}
              >
                <span className="text-3xl">{a.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold">{a.title}</div>
                  <div className="text-sm text-muted">{a.desc}</div>
                </div>
                {on ? <Check size={20} className="text-mint-ink" /> : <Lock size={18} className="text-muted" />}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <SectionTitle>أدوات</SectionTitle>
        <Card className="space-y-2">
          <Btn variant="soft" className="w-full" onClick={() => go("placement")}>
            🧪 إعادة اختبار تحديد المستوى
          </Btn>
          <Btn variant="white" className="w-full" onClick={() => go("leaderboard")}>
            🏆 لوحة المتصدرين
          </Btn>
        </Card>
      </section>

      <Card className="text-sm leading-relaxed text-muted">
        <div className="font-extrabold text-ink">عن هولا</div>
        تطبيق لتعلّم الإسبانية للعرب: دروس تفاعلية، نطق صوتي، تمرين نطق بالميكروفون، مدرّب تصريف
        الأفعال، مراجعة متباعدة، قصص، محادثات، قاموس، سلسلة يومية، ولوحة متصدرين — بدون قلوب
        ولا إعلانات.
      </Card>
    </div>
  );
}
