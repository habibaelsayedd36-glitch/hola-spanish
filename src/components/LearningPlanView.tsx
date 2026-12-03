"use client";

import { useMemo } from "react";
import { ArrowLeft, BookOpen, Brain, CheckCircle2, Clock3, Flame, GraduationCap, MessageCircle, Repeat, Sparkles, Target } from "lucide-react";
import { UNITS, isUnitUnlocked } from "@/lib/content";
import { useApp, type View } from "./AppShell";
import { Btn, Card, Progress, SectionTitle } from "./ui";

type Task = {
  id: string;
  title: string;
  detail: string;
  minutes: number;
  icon: typeof BookOpen;
  view: View;
  done: boolean;
  action: string;
};

const SKILL_INFO: Record<string, { label: string; view: View; icon: typeof Brain }> = {
  vocabulary: { label: "المفردات", view: "review", icon: Repeat },
  grammar: { label: "القواعد", view: "grammar", icon: GraduationCap },
  verbs: { label: "الأفعال", view: "verbs", icon: Repeat },
  listening: { label: "الاستماع", view: "path", icon: BookOpen },
  speaking: { label: "المحادثة", view: "characters", icon: MessageCircle },
  reading: { label: "القراءة", view: "stories", icon: BookOpen },
  writing: { label: "الكتابة", view: "writing", icon: BookOpen },
};

export default function LearningPlanView() {
  const { state, go, startLesson } = useApp();
  const nextLesson = useMemo(() => {
    for (let i = 0; i < UNITS.length; i += 1) {
      if (!isUnitUnlocked(i, state.lessons, state.profile.placementLevel)) break;
      const lesson = UNITS[i].lessons.find((item) => !state.lessons[item.id]);
      if (lesson) return lesson;
    }
    return null;
  }, [state.lessons, state.profile.placementLevel]);

  const weakest = useMemo(() => {
    return Object.entries(state.skills)
      .filter(([, value]) => value.correct + value.wrong >= 3)
      .map(([key, value]) => ({
        key,
        accuracy: Math.round((value.correct / Math.max(1, value.correct + value.wrong)) * 100),
      }))
      .sort((a, b) => a.accuracy - b.accuracy)[0] ?? null;
  }, [state.skills]);

  const tasks: Task[] = [];
  if (!state.profile.placementDone) {
    tasks.push({
      id: "placement",
      title: "حدّد مستواك في الإسباني",
      detail: "اختبار قصير يضبط نقطة البداية ويفتح الوحدات المناسبة",
      minutes: 5,
      icon: Target,
      view: "placement",
      done: false,
      action: "ابدأ الاختبار",
    });
  }
  if (state.dueKeys.length > 0) {
    tasks.push({
      id: "review",
      title: "راجع الكلمات المستحقة",
      detail: `${state.dueKeys.length} بطاقة جاهزة للمراجعة المتباعدة`,
      minutes: Math.max(3, Math.ceil(state.dueKeys.length * 0.3)),
      icon: Repeat,
      view: "review",
      done: false,
      action: "ابدأ المراجعة",
    });
  }
  if (nextLesson) {
    tasks.push({
      id: "lesson",
      title: `درس جديد: ${nextLesson.title}`,
      detail: "تعلّم كلمات وتراكيب جديدة واختبر فهمك",
      minutes: 10,
      icon: BookOpen,
      view: "path",
      done: false,
      action: "ابدأ الدرس",
    });
  }
  if (weakest) {
    const info = SKILL_INFO[weakest.key];
    if (info) {
      tasks.push({
        id: "weakness",
        title: `قوّي مهارة ${info.label}`,
        detail: `دقتك الحالية ${weakest.accuracy}% — خصص لها تدريبًا إضافيًا`,
        minutes: 5,
        icon: info.icon,
        view: info.view,
        done: false,
        action: "تدرّب الآن",
      });
    }
  }
  if (!tasks.length) {
    tasks.push({
      id: "conversation",
      title: "مارس محادثة قصيرة",
      detail: "حافظ على مستواك باستخدام الإسبانية في موقف واقعي",
      minutes: 5,
      icon: MessageCircle,
      view: "characters",
      done: false,
      action: "ابدأ محادثة",
    });
    tasks.push({
      id: "story",
      title: "اقرأ قصة بالإسباني",
      detail: "طوّر الفهم والقراءة من خلال قصة تفاعلية",
      minutes: 7,
      icon: BookOpen,
      view: "stories",
      done: false,
      action: "اقرأ قصة",
    });
  }

  const totalMinutes = tasks.reduce((sum, task) => sum + task.minutes, 0);
  const progress = Math.min(100, Math.round((state.todayXp / state.profile.dailyGoal) * 100));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-bold text-muted">خطة تتحدث حسب أدائك</div>
          <h1 className="text-2xl font-extrabold">خطتك الشخصية 🎯</h1>
        </div>
        <span className="rounded-2xl bg-brand-soft px-3 py-2 text-sm font-extrabold text-brand-ink">
          <Clock3 className="me-1 inline" size={16} /> {totalMinutes} دقيقة
        </span>
      </div>

      <Card>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-soft text-mint-ink">
            <Flame size={25} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold">هدفك اليومي</div>
            <div className="text-sm text-muted">{state.todayXp} من {state.profile.dailyGoal} XP</div>
          </div>
          <div className="text-xl font-extrabold text-brand">{progress}%</div>
        </div>
        <Progress value={progress} className="mt-3 h-3" />
      </Card>

      <div>
        <SectionTitle>مهامك المقترحة اليوم</SectionTitle>
        <div className="mt-3 space-y-3">
          {tasks.map((task, index) => {
            const Icon = task.icon;
            return (
              <Card key={task.id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                    <Icon size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-muted">المهمة {index + 1}</span>
                      <span className="text-xs font-bold text-muted">· {task.minutes} دقائق</span>
                    </div>
                    <h2 className="mt-0.5 font-extrabold">{task.title}</h2>
                    <p className="mt-1 text-sm text-muted">{task.detail}</p>
                    <Btn
                      size="sm"
                      className="mt-3"
                      onClick={() => {
                        if (task.id === "lesson" && nextLesson) startLesson(nextLesson.id);
                        else go(task.view);
                      }}
                    >
                      {task.action} <ArrowLeft className="ms-1" size={16} />
                    </Btn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <Card className="border-brand/25 bg-brand-soft/40">
        <div className="flex items-center gap-2 font-extrabold text-brand-ink">
          <Sparkles size={19} /> كيف اتبنت خطتك؟
        </div>
        <p className="mt-2 text-sm leading-6 text-muted">
          بنرتّب الأولويات حسب اختبار تحديد المستوى، والدروس المتاحة، والكلمات المستحقة للمراجعة،
          ونتائجك في المهارات المختلفة. كل ما تتقدم، الاقتراحات بتتغير تلقائيًا.
        </p>
      </Card>
    </div>
  );
}
