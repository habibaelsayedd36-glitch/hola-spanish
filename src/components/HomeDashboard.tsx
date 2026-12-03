"use client";

import { ArrowLeft, BookOpen, Brain, Check, ChevronLeft, Flame, Gem, GraduationCap, Headphones, KeyRound, Lock, MessageCircle, PenLine, Play, Sparkles, Target, Trophy, Zap } from "lucide-react";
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
    { icon: MessageCircle, title: "اتكلمي مع لولو", detail: "محادثة ومواقف يومية", action: () => go("characters"), color: "coral" },
    { icon: KeyRound, title: "غرف الهروب", detail: "اتعلمي وإنتِ بتحلي ألغاز", action: () => go("escape"), color: "gold" },
    { icon: Sparkles, title: "من محتواكي", detail: "حوّلي فيديو أو مقال لدرس", action: () => go("studio"), color: "purple" },
    { icon: Brain, title: "مراجعة ذكية", detail: state.dueKeys.length + " كارت مستنيكي", action: () => go("review"), color: "blue" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <section className="duo-welcome">
        <div className="duo-welcome-copy">
          <div className="duo-eyebrow"><span className="duo-spark">✦</span> HOLA SPANISH · ¡VAMOS!</div>
          <h1>يلا نكمّل رحلتنا، {p.name === "متعلم" ? "يا بطلة" : p.name}!</h1>
          <p>خطوة صغيرة كل يوم هتقرّبك من إنك تتكلمي إسباني بثقة.</p>
          {nextLesson ? (
            <button className="duo-primary-cta" onClick={() => startLesson(nextLesson!.id)}>
              <Play size={18} fill="currentColor" /> ابدئي درس النهارده <ChevronLeft size={18}/>
            </button>
          ) : (
            <button className="duo-primary-cta" onClick={() => go("review")}>راجعي اللي اتعلمتيه <ArrowLeft size={18}/></button>
          )}
        </div>
        <div className="duo-mascot-stage">
          <div className="duo-orbit orbit-one"/><div className="duo-orbit orbit-two"/>
          <div className="duo-mascot-emoji"><Mascot size={100}/></div>
          <div className="duo-speech">¡Hola! جاهزة؟</div>
        </div>
      </section>

      <section className="duo-stats" aria-label="إحصائيات التعلّم">
        <div className="duo-stat"><Flame size={22}/><strong>{p.streak}</strong><span>أيام متتالية</span></div>
        <div className="duo-stat"><Gem size={22}/><strong>{p.gems}</strong><span>جوهرة</span></div>
        <div className="duo-stat"><Zap size={22}/><strong>{p.xp}</strong><span>نقطة خبرة</span></div>
        <div className="duo-stat"><Trophy size={22}/><strong>{pct}%</strong><span>إتمام المنهج</span></div>
      </section>

      <div className="duo-dashboard-grid">
        <section className="duo-path-panel">
          <div className="duo-section-heading">
            <div><span className="duo-kicker">LEARNING PATH</span><h2>مسار التعلّم</h2><p>اتقدمي مرحلة ورا مرحلة وافتحي دروس جديدة</p></div>
            <button className="duo-link" onClick={() => go("curriculum")}>كل المنهج <ArrowLeft size={15}/></button>
          </div>

          {UNITS.map((unit, unitIndex) => {
            const unlocked = isUnitUnlocked(unitIndex, state.lessons, p.placementLevel);
            const unitDone = unit.lessons.every((lesson) => Boolean(state.lessons[lesson.id]));
            const currentIndex = unit.lessons.findIndex((lesson) => !state.lessons[lesson.id]);
            const isCurrent = unitIndex === activeUnitIndex && unlocked && !unitDone;
            return (
              <section className={`duo-unit ${isCurrent ? "is-current" : ""} ${unitDone ? "is-done" : ""} ${!unlocked ? "is-locked" : ""}`} key={unit.id}>
                <div className="duo-unit-header">
                  <div className="duo-unit-icon">{unit.icon}</div>
                  <div className="duo-unit-title"><span>{unit.level} · الوحدة {unitIndex + 1}</span><h3>{unit.title}</h3><p>{unit.subtitle}</p></div>
                  <div className="duo-unit-progress">{unit.lessons.filter(l => state.lessons[l.id]).length}/{unit.lessons.length}</div>
                </div>
                <div className="duo-lesson-path">
                  {unit.lessons.map((lesson, lessonIndex) => {
                    const completed = Boolean(state.lessons[lesson.id]);
                    const lessonUnlocked = unlocked && (completed || lessonIndex === 0 || Boolean(state.lessons[unit.lessons[lessonIndex - 1]?.id]));
                    const current = isCurrent && lessonIndex === currentIndex;
                    return (
                      <div className={`duo-node-wrap node-${lessonIndex % 3}`} key={lesson.id}>
                        <button
                          className={`duo-lesson-node ${completed ? "completed" : ""} ${current ? "current" : ""} ${!lessonUnlocked ? "locked" : ""}`}
                          disabled={!lessonUnlocked}
                          onClick={() => startLesson(lesson.id)}
                          aria-label={lesson.title}
                        >
                          {completed ? <Check size={25} strokeWidth={3}/> : !lessonUnlocked ? <Lock size={20}/> : <span>{lesson.icon}</span>}
                        </button>
                        <span className="duo-node-label">{lesson.title}</span>
                        {current ? <span className="duo-node-bubble">ابدئي هنا</span> : null}
                      </div>
                    );
                  })}
                </div>
                {!unlocked ? <div className="duo-lock-note"><Lock size={14}/> اكملي الوحدة اللي قبلها عشان تفتحي دي</div> : null}
              </section>
            );
          })}
        </section>

        <aside className="duo-side-column">
          <section className="duo-goal-card">
            <div className="duo-section-heading compact"><div><span className="duo-kicker">DAILY GOAL</span><h2>هدفك النهارده</h2></div><Target size={25}/></div>
            <div className="duo-goal-number">{state.todayXp}<span> / {p.dailyGoal} XP</span></div>
            <Progress value={Math.min(100, p.dailyGoal ? state.todayXp / p.dailyGoal * 100 : 0)} className="mt-3 h-3"/>
            <p>{state.dailyLessonDone ? "برافو! خلصتي درس النهارده 🎉" : "درس واحد كفاية عشان تحافظي على تقدمك."}</p>
            {state.dailyLessonDone && !state.dailyChallengeDone ? (
              <button className="duo-secondary-cta" onClick={() => void api("/api/challenge", { day }).then(() => toast("استلمتي مكافأة التحدي!", "ok")).catch((e: Error) => toast(e.message, "err"))}>استلمي +15 XP</button>
            ) : null}
          </section>

          <section className="duo-tools-card">
            <div className="duo-section-heading compact"><div><span className="duo-kicker">PRACTICE ZONE</span><h2>اتمرّني بطريقتك</h2></div><Sparkles size={23}/></div>
            {tools.map((tool) => {
              const Icon = tool.icon;
              return <button className="duo-tool-row" key={tool.title} onClick={tool.action}><span className={`duo-tool-icon ${tool.color}`}><Icon size={20}/></span><span className="duo-tool-text"><b>{tool.title}</b><small>{tool.detail}</small></span><ChevronLeft size={17}/></button>;
            })}
          </section>

          <button className="duo-placement-card" onClick={() => go("placement")}><GraduationCap size={25}/><span><b>مش عارفة مستواكي؟</b><small>اعملي اختبار تحديد المستوى</small></span><ArrowLeft size={17}/></button>
        </aside>
      </div>
    </div>
  );
}
