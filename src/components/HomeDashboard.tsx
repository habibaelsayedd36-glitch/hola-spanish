"use client";

import { ArrowLeft, Brain, Check, ChevronLeft, Flame, Gem, KeyRound, Lock, MessageCircle, Play, Sparkles, Target, Trophy, Zap } from "lucide-react";
import { useApp } from "./AppShell";
import { LESSONS, UNITS, isUnitUnlocked } from "@/lib/content";
import { Progress } from "./ui";
import { Mascot } from "./Mascot";

export default function HomeDashboard() {
  const { state, go, startLesson, api, toast, day } = useApp();
  const p = state.profile;
  const done = Object.keys(state.lessons).length;
  const total = LESSONS.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  let activeUnitIndex = 0;
  let nextLesson: (typeof UNITS)[number]["lessons"][number] | null = null;
  for (let i = 0; i < UNITS.length; i++) {
    if (!isUnitUnlocked(i, state.lessons, p.placementLevel)) break;
    const pending = UNITS[i].lessons.find((lesson) => !state.lessons[lesson.id]);
    if (pending) { activeUnitIndex = i; nextLesson = pending; break; }
    activeUnitIndex = Math.min(i + 1, UNITS.length - 1);
  }
  const tools = [
    { icon: MessageCircle, title: "محادثة مع لولو", detail: "اتكلمي في مواقف حقيقية", action: () => go("characters"), tone: "coral" },
    { icon: KeyRound, title: "غرف المغامرات", detail: "افتحي الأبواب بحل الألغاز", action: () => go("escape"), tone: "gold" },
    { icon: Sparkles, title: "من محتواكي", detail: "حوّلي فيديو أو مقال لدرس", action: () => go("studio"), tone: "purple" },
    { icon: Brain, title: "مراجعة ذكية", detail: state.dueKeys.length + " كلمة مستنياكي", action: () => go("review"), tone: "blue" },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10 duo-home">
      <header className="duo-topline">
        <div className="flex items-center gap-2"><Mascot size={43}/><div><div className="text-[11px] font-black tracking-widest text-[#d24a43]">HOLA SPANISH</div><div className="text-xs font-bold text-[#8d8176]">رحلتك للإسبانية تبدأ هنا</div></div></div>
        <div className="flex items-center gap-3"><span className="duo-top-stat"><Flame size={19}/>{p.streak}</span><span className="duo-top-stat gem"><Gem size={19}/>{p.gems}</span></div>
      </header>

      <section className="duo-hero">
        <div className="duo-hero-copy"><span className="duo-pill">مستواكي · {p.placementLevel || "مبتدئة"}</span>
          <h1>{nextLesson ? "جاهزة لدرس جديد؟" : "يا سلام! خلصتي المسار 🎉"}</h1>
          <p>{nextLesson ? "كل خطوة صغيرة بتقربك من الكلام بالإسباني. يلا نبدأ!" : "راجعي اللي اتعلمتيه أو استكشفي تحديات جديدة."}</p>
          {nextLesson ? <button className="duo-start-button" onClick={() => startLesson(nextLesson!.id)}><Play size={19} fill="currentColor"/> ابدئي التعلّم <ChevronLeft size={19}/></button> : <button className="duo-start-button" onClick={() => go("review")}>ابدئي المراجعة <ArrowLeft size={18}/></button>}
        </div>
        <div className="duo-hero-mascot"><div className="duo-speech-bubble">¡Vamos! 💛</div><Mascot size={118} mood="cheer"/></div>
      </section>

      <section className="duo-progress-strip">
        <div className="flex items-center justify-between"><b>تقدمك في الرحلة</b><strong>{pct}%</strong></div>
        <Progress value={pct} className="mt-2 h-3"/>
        <div className="mt-1 flex justify-between text-[11px] font-bold text-[#988d82]"><span>{done} درس مكتمل</span><span>{total} درس</span></div>
      </section>

      <section className="duo-map-section">
        <div className="duo-map-heading"><div><span className="duo-map-kicker">YOUR LEARNING PATH</span><h2>طريقك للمستوى الجاي</h2><p>كمّلي الدروس بالترتيب وافتحي مراحل جديدة</p></div><button onClick={() => go("curriculum")}>كل المنهج <ArrowLeft size={15}/></button></div>
        {UNITS.map((unit, unitIndex) => {
          const unlocked = isUnitUnlocked(unitIndex, state.lessons, p.placementLevel);
          const unitDone = unit.lessons.every((lesson) => Boolean(state.lessons[lesson.id]));
          const currentIndex = unit.lessons.findIndex((lesson) => !state.lessons[lesson.id]);
          const isCurrent = unitIndex === activeUnitIndex && unlocked && !unitDone;
          const count = unit.lessons.filter(l => state.lessons[l.id]).length;
          return <section className={`duo-map-unit ${isCurrent ? "active" : ""} ${unitDone ? "finished" : ""} ${!unlocked ? "locked" : ""}`} key={unit.id}>
            <div className="duo-map-unit-head"><div className="duo-map-unit-icon">{unit.icon}</div><div className="min-w-0 flex-1"><div className="duo-map-unit-meta">المستوى {unit.level} · الوحدة {unitIndex + 1}</div><h3>{unit.title}</h3><p>{unit.subtitle}</p></div><span className="duo-map-count">{count}/{unit.lessons.length}</span></div>
            <div className="duo-map-trail">
              {unit.lessons.map((lesson, lessonIndex) => {
                const completed = Boolean(state.lessons[lesson.id]);
                const lessonUnlocked = unlocked && (completed || lessonIndex === 0 || Boolean(state.lessons[unit.lessons[lessonIndex - 1]?.id]));
                const current = isCurrent && lessonIndex === currentIndex;
                return <div className={`duo-map-stop stop-${lessonIndex % 4}`} key={lesson.id}>
                  <button className={`duo-map-node ${completed ? "done" : ""} ${current ? "now" : ""} ${!lessonUnlocked ? "sealed" : ""}`} disabled={!lessonUnlocked} onClick={() => startLesson(lesson.id)} aria-label={lesson.title}>
                    {completed ? <Check size={26} strokeWidth={3.5}/> : !lessonUnlocked ? <Lock size={20}/> : <span>{lesson.icon}</span>}
                  </button>
                  <span className="duo-map-label">{lesson.title}</span>
                  {current ? <span className="duo-map-here">ابدئي هنا</span> : null}
                </div>;
              })}
            </div>
            {!unlocked ? <div className="duo-map-locked-note"><Lock size={13}/> اكملي المرحلة السابقة عشان تفتحي دي</div> : null}
            {unitDone ? <div className="duo-map-complete">✨ خلصتي الوحدة دي!</div> : null}
          </section>;
        })}
      </section>

      <section className="duo-daily-card">
        <div className="duo-daily-icon">🎯</div><div className="min-w-0 flex-1"><div className="font-black text-[#49372c]">هدف النهارده</div><p className="text-xs text-[#8f8175]">{state.dailyLessonDone ? "برافو! حققتي هدف النهارده." : "درس واحد النهارده يحافظ على استمراريتك."}</p><div className="mt-2"><Progress value={Math.min(100, p.dailyGoal ? state.todayXp / p.dailyGoal * 100 : 0)} className="h-2"/></div></div><strong>{state.todayXp}/{p.dailyGoal} XP</strong>
        {state.dailyLessonDone && !state.dailyChallengeDone ? <button className="duo-claim" onClick={() => void api("/api/challenge", { day }).then(() => toast("استلمتي مكافأة التحدي!", "ok")).catch((e: Error) => toast(e.message, "err"))}>استلمي المكافأة +15 XP</button> : null}
      </section>

      <section className="duo-extras"><div className="duo-extras-heading"><div><span className="duo-map-kicker">MORE WAYS TO LEARN</span><h2>كمّلي اللعب والتعلّم</h2></div></div><div className="duo-extras-grid">{tools.map((tool) => { const Icon = tool.icon; return <button className="duo-extra-tile" key={tool.title} onClick={tool.action}><span className={`duo-extra-icon ${tool.tone}`}><Icon size={23}/></span><span><b>{tool.title}</b><small>{tool.detail}</small></span><ChevronLeft size={17}/></button>; })}</div></section>
      <button className="duo-placement-link" onClick={() => go("placement")}><Trophy size={20}/> مش عارفة مستواكي؟ اعملي اختبار تحديد المستوى <ArrowLeft size={17}/></button>
    </div>
  );
}
