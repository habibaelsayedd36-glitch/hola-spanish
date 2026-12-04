"use client";

import { ArrowLeft, BookOpen, Brain, Check, ChevronLeft, Flame, Gem, Headphones, KeyRound, MessageCircle, Mic2, Play, Sparkles, Target, Trophy, Zap } from "lucide-react";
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
  const unit = UNITS[activeUnitIndex];
  const unitDone = unit.lessons.filter((lesson) => Boolean(state.lessons[lesson.id])).length;
  const quickActions = [
    { icon: MessageCircle, title: "محادثة حقيقية", sub: "اتكلمي من أول يوم", action: () => go("characters"), tone: "lavender" },
    { icon: Headphones, title: "اسمعي واتعلمي", sub: "درّبي ودنك على الإسباني", action: () => go("stories"), tone: "peach" },
    { icon: Mic2, title: "النطق والكلام", sub: "جرّبي صوتك", action: () => go("review"), tone: "mint" },
    { icon: KeyRound, title: "مغامرة اليوم", sub: "اتعلمي وإنتِ بتحلي", action: () => go("escape"), tone: "yellow" },
  ];
  return (
    <div className="hola-home-v3">
      <header className="hola-home-top">
        <div className="hola-home-brand"><span className="hola-home-logo"><Mascot size={42}/></span><div><b>HOLA<span>.</span></b><small>مساحتك لتعلّم الإسباني</small></div></div>
        <div className="hola-home-stats"><span><Flame size={17}/>{p.streak} <small>يوم</small></span><span><Gem size={17}/>{p.gems}</span></div>
      </header>

      <section className="hola-welcome-panel">
        <div className="hola-welcome-copy">
          <span className="hola-eyebrow">¡HOLA, {p.name && p.name !== "متعلم" ? p.name.toUpperCase() : "AMIGA"}!</span>
          <h1>الإسباني مش مذاكرة…<br/><em>دي رحلة هنعيشها سوا.</em></h1>
          <p>اسمعي، شوفي، جرّبي تتكلمي. وأنا هساعدك خطوة بخطوة.</p>
          <div className="hola-welcome-tags"><span><Sparkles size={13}/> تعلّم على مزاجك</span><span><Zap size={13}/> دروس قصيرة</span></div>
        </div>
        <div className="hola-welcome-character"><div className="hola-character-bubble">¡Vamos!<br/><small>يلا بينا 💜</small></div><Mascot size={150} mood="cheer"/></div>
      </section>

      <section className="hola-continue-section">
        <div className="hola-section-heading"><div><span className="hola-eyebrow">YOUR NEXT STEP</span><h2>نكمل من هنا؟</h2></div><span className="hola-level-chip">المستوى {p.placementLevel || "A1"}</span></div>
        <div className="hola-continue-card">
          <div className="hola-continue-art"><span>{nextLesson?.icon || "🎉"}</span><small>الدرس الجاي</small></div>
          <div className="hola-continue-info"><span className="hola-mini-label">الوحدة {activeUnitIndex + 1} · {unit.title}</span><h3>{nextLesson?.title || "خلصتي كل الدروس!"}</h3><p>{nextLesson ? "هنشرح الفكرة الأول، وبعدها نطبّقها مع بعض." : "وقت المراجعة والمحادثة!"}</p><button onClick={() => nextLesson ? startLesson(nextLesson.id) : go("review")}><Play size={16} fill="currentColor"/> {nextLesson ? "ابدئي الدرس" : "ابدئي المراجعة"} <ArrowLeft size={16}/></button></div>
          <div className="hola-continue-progress"><b>{unitDone}/{unit.lessons.length}</b><small>في الوحدة</small><Progress value={unit.lessons.length ? unitDone / unit.lessons.length * 100 : 0}/></div>
        </div>
      </section>

      <section className="hola-daily-focus">
        <div className="hola-focus-icon">🎯</div><div className="hola-focus-copy"><b>هدفك النهارده</b><p>{state.dailyLessonDone ? "برافو! خلصتي درس النهارده 👏" : "10 دقايق كفاية تعملي فرق."}</p><Progress value={Math.min(100, p.dailyGoal ? state.todayXp / p.dailyGoal * 100 : 0)}/></div><strong>{state.todayXp}<small>/{p.dailyGoal} XP</small></strong>
        {state.dailyLessonDone && !state.dailyChallengeDone ? <button className="hola-reward-button" onClick={() => void api("/api/challenge", { day }).then(() => toast("استلمتي مكافأة التحدي!", "ok")).catch((e: Error) => toast(e.message, "err"))}>استلمي +15 XP</button> : null}
      </section>

      <section className="hola-quick-section">
        <div className="hola-section-heading"><div><span className="hola-eyebrow">CHOOSE YOUR EXPERIENCE</span><h2>تحبي تتعلمي إزاي النهارده؟</h2></div><span className="hola-heading-spark">✳</span></div>
        <div className="hola-quick-grid">{quickActions.map((item) => { const Icon = item.icon; return <button key={item.title} className="hola-quick-card" onClick={item.action}><span className={"hola-quick-icon " + item.tone}><Icon size={22}/></span><b>{item.title}</b><small>{item.sub}</small><ChevronLeft size={17}/></button>; })}</div>
      </section>

      <section className="hola-progress-section">
        <div className="hola-section-heading"><div><span className="hola-eyebrow">YOUR JOURNEY</span><h2>شايفة وصلتي لفين؟</h2></div><button onClick={() => go("curriculum")}>كل الرحلة <ArrowLeft size={15}/></button></div>
        <div className="hola-overall-progress"><div><b>{pct}%</b><span>من المنهج خلصتيه</span></div><Progress value={pct}/><small>{done} من {total} درس</small></div>
        <div className="hola-unit-list">{UNITS.slice(0, 4).map((item, i) => { const unlocked = isUnitUnlocked(i, state.lessons, p.placementLevel); const count = item.lessons.filter((lesson) => Boolean(state.lessons[lesson.id])).length; const finished = count === item.lessons.length; return <button key={item.id} className={"hola-unit-row " + (unlocked ? "unlocked" : "locked")} onClick={() => go("curriculum")}><span className="hola-unit-emoji">{finished ? "🏆" : unlocked ? item.icon : "🔒"}</span><span className="hola-unit-copy"><b>{item.title}</b><small>المستوى {item.level} · {count}/{item.lessons.length} دروس</small></span><span className="hola-unit-state">{finished ? <Check size={18}/> : <ChevronLeft size={18}/>}</span></button>; })}</div>
      </section>

      <div className="hola-home-footer"><span><BookOpen size={17}/> كل يوم كلمة جديدة، وكل كلمة خطوة لقدّام.</span><button onClick={() => go("placement")}><Trophy size={16}/> اختبري مستواكي</button></div>
    </div>
  );
}
