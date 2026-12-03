"use client";

import { useEffect, useState } from "react";
import { BookOpen, BriefcaseBusiness, CheckCircle2, Link2, Loader2, MessageCircle, Plane, Send, Sparkles, Target } from "lucide-react";
import { useApp } from "./AppShell";

const GOALS = [
  { id: "travel", title: "السفر والتعامل اليومي", desc: "المطار، الفندق، المطاعم والاتجاهات", icon: Plane },
  { id: "work", title: "الشغل مع عملاء أجانب", desc: "اجتماعات، إيميلات، تفاوض وخدمة عملاء", icon: BriefcaseBusiness },
  { id: "interview", title: "مقابلات العمل", desc: "التعريف بنفسك والإجابة بثقة", icon: MessageCircle },
  { id: "study", title: "الدراسة والاختبارات", desc: "قراءة وكتابة ومفردات أكاديمية", icon: BookOpen },
] as const;

type GeneratedLesson = {
  title: string; level: string; summary: string; explanation: string;
  vocabulary: { spanish: string; arabic: string; example: string }[];
  phrases: { spanish: string; arabic: string }[];
  exercises: { question: string; options: string[]; answer: number; explanation: string }[];
  conversation: { spanish: string; arabic: string }[];
};

export default function PersonalLearningStudio() {
  const { toast } = useApp();
  const [goal, setGoal] = useState("travel");
  const [source, setSource] = useState("");
  const [notes, setNotes] = useState("");
  const [channel, setChannel] = useState("telegram");
  const [lesson, setLesson] = useState<GeneratedLesson | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { try { const v = localStorage.getItem("hola_personal_goal"); if (v) setGoal(v); const saved = localStorage.getItem("hola_generated_lesson"); if (saved) setLesson(JSON.parse(saved) as GeneratedLesson); } catch {} }, []);

  const choose = (id: string) => {
    setGoal(id);
    try { localStorage.setItem("hola_personal_goal", id); } catch {}
  };

  async function generateLesson() {
    if (notes.trim().length < 80) {
      setError("اكتبي أو الصقي محتوى أطول شوية (على الأقل 80 حرف) عشان نقدر نبني منه درس مفيد.");
      return;
    }
    setBusy(true); setError(""); setLesson(null); setAnswers({});
    try {
      const response = await fetch("/api/personal-learning", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, source: source.trim(), content: notes.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "حصل خطأ أثناء إنشاء الدرس.");
      setLesson(data.lesson as GeneratedLesson);
      toast("الدرس جهز! ابدئي بالفهم وبعدها حلّي التمارين.", "ok");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر إنشاء الدرس. حاولي تاني.");
    } finally { setBusy(false); }
  }

  const goalName = GOALS.find(g => g.id === goal)?.title ?? "السفر";

  return <div className="mx-auto max-w-6xl space-y-6 pb-10">
    <header className="relative overflow-hidden rounded-[2rem] bg-[#172d29] p-6 text-white sm:p-9">
      <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full bg-emerald-300/10 blur-3xl" />
      <div className="relative"><div className="flex items-center gap-2 text-xs font-black tracking-widest text-emerald-200"><Sparkles size={15}/> YOUR PERSONAL SPANISH STUDIO</div>
      <h1 className="mt-4 text-3xl font-black sm:text-5xl">اتعلمي من اللي بتحبيه</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-white/70">اختاري هدفك، والصقي محتوى حقيقي يهمك. هحوّله لشرح بالعربي، مفردات، عبارات، حوار وتمارين بالإسباني.</p></div>
    </header>

    <section className="space-y-4">
      <div><div className="text-xs font-black tracking-widest text-emerald-700">01 · YOUR GOAL</div><h2 className="mt-1 text-2xl font-black">إنتِ بتتعلمي الإسباني ليه؟</h2></div>
      <div className="grid gap-3 sm:grid-cols-2">{GOALS.map(g => { const Icon = g.icon; return <button key={g.id} onClick={() => choose(g.id)} className={`rounded-3xl border p-5 text-start transition ${goal === g.id ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20" : "border-sand bg-surface hover:border-emerald-300"}`}>
        <div className="flex items-center justify-between"><Icon className="text-emerald-700" size={25}/>{goal === g.id && <CheckCircle2 className="text-emerald-600"/>}</div><h3 className="mt-4 font-black">{g.title}</h3><p className="mt-1 text-sm text-muted">{g.desc}</p>
      </button>; })}</div>
      <p className="text-xs text-muted">الهدف المختار: <b>{goalName}</b> — محفوظ على جهازك.</p>
    </section>

    <section className="rounded-3xl border border-sand bg-surface p-5 sm:p-7">
      <div className="text-xs font-black tracking-widest text-emerald-700">02 · TURN CONTENT INTO A LESSON</div>
      <h2 className="mt-1 text-2xl font-black">حوّلي فيديو أو مقال لدرس إسباني</h2>
      <p className="mt-2 text-sm leading-6 text-muted">حطي الرابط للرجوع للمصدر، والصقي النص أو التفريغ هنا. إنشاء الدرس بيشتغل على النص الملصوق؛ مش هنفترض إننا قدرنا نسحب كلام الفيديو تلقائيًا من أي موقع.</p>
      <label className="mt-5 block text-sm font-bold">رابط المصدر (اختياري)</label>
      <div className="mt-2 flex items-center gap-2 rounded-2xl border border-sand bg-paper px-3"><Link2 size={17} className="shrink-0 text-muted"/><input value={source} onChange={e=>setSource(e.target.value)} placeholder="https://..." className="w-full bg-transparent py-3 text-sm outline-none" dir="ltr"/></div>
      <label className="mt-4 block text-sm font-bold">النص أو تفريغ الفيديو / الأغنية / المقال</label>
      <textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={7} placeholder="الصقي هنا المحتوى اللي عايزة تتعلمي منه..." className="mt-2 w-full rounded-2xl border border-sand bg-paper p-4 text-sm leading-7 outline-none focus:border-emerald-500"/>
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</p>}
      <button disabled={busy || notes.trim().length < 80} onClick={generateLesson} className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#173b32] px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? <Loader2 className="animate-spin" size={17}/> : <Sparkles size={17}/>} {busy ? "بنجهّز الدرس..." : "أنشئي درسي من المحتوى"}</button>
      <p className="mt-2 text-xs text-muted">المحتوى بيتبعت لخدمة الذكاء الاصطناعي المفعّلة على التطبيق لإنشاء الدرس.</p>
    </section>

    {lesson && <section className="space-y-4 rounded-3xl border border-emerald-300/50 bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-xs font-black tracking-widest text-emerald-700">YOUR GENERATED LESSON</div><h2 className="mt-1 text-2xl font-black">{lesson.title}</h2></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-900">{lesson.level}</span></div>
      <p className="text-sm leading-7 text-muted">{lesson.summary}</p>
      <div className="rounded-2xl bg-[#172d29] p-4 text-white"><h3 className="font-black">افهمي الأول</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-white/85">{lesson.explanation}</p></div>
      <div><h3 className="mb-3 text-lg font-black">الكلمات المهمة</h3><div className="grid gap-2 sm:grid-cols-2">{lesson.vocabulary.map((v,i)=><div key={i} className="rounded-2xl bg-paper p-3"><b className="text-lg text-emerald-800" dir="ltr">{v.spanish}</b><p className="text-sm font-bold">{v.arabic}</p><p className="mt-1 text-xs text-muted" dir="ltr">{v.example}</p></div>)}</div></div>
      <div><h3 className="mb-3 text-lg font-black">عبارات جاهزة للاستخدام</h3><div className="space-y-2">{lesson.phrases.map((p,i)=><div key={i} className="rounded-xl border border-sand p-3"><b dir="ltr" className="text-emerald-800">{p.spanish}</b><p className="text-sm text-muted">{p.arabic}</p></div>)}</div></div>
      <div><h3 className="mb-3 text-lg font-black">اختبري فهمك</h3><div className="space-y-4">{lesson.exercises.map((q,i)=><div key={i} className="rounded-2xl bg-paper p-4"><p className="font-bold">{i+1}. {q.question}</p><div className="mt-3 grid gap-2">{q.options.map((o,j)=><button key={j} onClick={()=>setAnswers(a=>({...a,[i]:j}))} className={`rounded-xl border p-3 text-start text-sm font-semibold ${answers[i]===j?"border-emerald-500 bg-emerald-50":"border-sand bg-surface"}`}>{o}</button>)}</div>{answers[i]!==undefined && <p className={`mt-3 text-sm leading-6 ${answers[i]===q.answer?"text-emerald-700":"text-rose-700"}`}>{answers[i]===q.answer?"إجابة صحيحة! ":"راجعي الإجابة: "}{q.explanation}</p>}</div>)}</div></div>
      <div><h3 className="mb-3 text-lg font-black">حوار من نفس الموضوع</h3><div className="space-y-2">{lesson.conversation.map((c,i)=><div key={i} className="rounded-xl border border-sand p-3"><b dir="ltr" className="text-emerald-800">{c.spanish}</b><p className="text-sm text-muted">{c.arabic}</p></div>)}</div></div>
    </section>}

    <section className="rounded-3xl border border-sand bg-surface p-5 sm:p-7">
      <div className="text-xs font-black tracking-widest text-emerald-700">03 · DAILY VOICE COACH</div><h2 className="mt-1 text-2xl font-black">مدربك اليومي على WhatsApp أو Telegram</h2>
      <p className="mt-2 text-sm leading-6 text-muted">الخطة: توصلك مهمة صوتية قصيرة، تردّي برسالة صوتية، ويتراجع النطق والقواعد وتتسجل أخطاؤك للمراجعة.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{[{id:"whatsapp",title:"WhatsApp",icon:MessageCircle},{id:"telegram",title:"Telegram",icon:Send}].map(c=>{const Icon=c.icon;return <button key={c.id} onClick={()=>setChannel(c.id)} className={`rounded-2xl border p-4 text-start ${channel===c.id?"border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20":"border-sand"}`}><Icon className="text-emerald-700"/><b className="mt-2 block">{c.title}</b><span className="text-xs text-muted">رسائل صوتية يومية</span></button>})}</div>
      <div className="mt-4 rounded-2xl bg-paper p-4 text-sm leading-6"><b>حالة الربط:</b> اختيار القناة محفوظ داخل الجلسة فقط. تشغيل بوت فعلي واستقبال voice notes محتاج بيانات مزوّد الخدمة وWebhook؛ مش هنعرضه كأنه متصل قبل الإعداد.</div>
    </section>
  </div>;
}
