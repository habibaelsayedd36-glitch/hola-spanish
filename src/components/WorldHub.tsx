"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, AudioLines, BookOpen, Brain, Check, ChevronLeft, Compass, Crown, LockKeyhole, MapPin, MessageCircle, Mic2, Sparkles, Star, Swords, Trophy, WandSparkles } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { Card, Btn, cn } from "./ui";

type Mission = { id: string; title: string; place: string; level: string; xp: number; icon: string; color: string; description: string; prompt: string; answers: string[]; correct: number; hint: string };

const MISSIONS: Mission[] = [
  { id: "cafe", title: "اطلب قهوتك", place: "مقهى كارلوس · مدريد", level: "A1", xp: 35, icon: "☕", color: "from-amber-500/20 to-orange-500/5", description: "كارلوس مستنيك على البار. اطلب مشروبك وحدد إضافاتك وادفع الحساب بالإسباني.", prompt: "¿Qué te pongo?", answers: ["Un café con leche, por favor.", "¿Dónde está la estación?", "Me llamo Ana."], correct: 0, hint: "اطلب قهوة بالحليب بأدب: Un café con leche, por favor." },
  { id: "metro", title: "الطريق للمترو", place: "شارع غراسيا · برشلونة", level: "A1", xp: 40, icon: "🚇", color: "from-sky-500/20 to-cyan-500/5", description: "أنت تايه في برشلونة. اسأل عن محطة المترو وافهم الاتجاهات.", prompt: "¿Cómo puedo llegar al metro?", answers: ["Quiero una mesa para dos.", "Sigue todo recto y gira a la derecha.", "Tengo veinte años."], correct: 1, hint: "اسمع الاتجاهات: Sigue recto = امشِ على طول." },
  { id: "mystery", title: "سر الرسالة المفقودة", place: "مهمة غموض · إشبيلية", level: "A2", xp: 70, icon: "🕵️", color: "from-violet-500/20 to-fuchsia-500/5", description: "وصلتك رسالة غامضة. حل اللغز بفهم الجملة الإسبانية واختيار الدليل الصحيح.", prompt: "«La llave está debajo del libro». ¿Dónde está la llave?", answers: ["تحت الكتاب", "فوق المكتب", "داخل الحقيبة"], correct: 0, hint: "debajo de = تحت." },
  { id: "market", title: "تفاوض في السوق", place: "سوق لا بوكيريا · برشلونة", level: "A2", xp: 55, icon: "🍊", color: "from-emerald-500/20 to-teal-500/5", description: "اشتري فاكهة طازة واسأل عن السعر وحاول تطلب خصم بطريقة لطيفة.", prompt: "¿Cuánto cuestan las naranjas?", answers: ["Son tres euros el kilo.", "Estoy cansado.", "Hasta mañana."], correct: 0, hint: "السؤال عن السعر: ¿Cuánto cuesta? للمفرد، و¿cuánto cuestan? للجمع." },
];

const DESTINATIONS = [
  { name: "مدريد", country: "إسبانيا", icon: "🏙️", tag: "الحياة اليومية", detail: "مقاهي، مواصلات، تعارف" },
  { name: "برشلونة", country: "إسبانيا", icon: "🌊", tag: "المدينة الساحلية", detail: "السوق، الشاطئ، الاتجاهات" },
  { name: "مكسيكو سيتي", country: "المكسيك", icon: "🌮", tag: "ثقافة لاتينية", detail: "الطعام، اللهجة، الصداقات" },
];

export default function WorldHub() {
  const { state, go, startChat } = useApp();
  const [active, setActive] = useState<Mission | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [tab, setTab] = useState<"map" | "missions">("map");
  const missionPanelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active && tab === "missions") {
      missionPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [active, tab]);
  const doneXp = useMemo(() => MISSIONS.filter((m) => completed.includes(m.id)).reduce((n, m) => n + m.xp, 0), [completed]);
  const finish = () => {
    if (!active || choice === null || choice !== active.correct || completed.includes(active.id)) return;
    setCompleted((old) => [...old, active.id]);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#111827] p-5 text-white shadow-2xl sm:p-7">
        <div className="absolute -end-16 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute -bottom-24 start-1/3 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-violet-200"><Sparkles size={14}/> HOLA WORLD · BETA</span>
            <span className="flex items-center gap-1 text-sm font-bold text-amber-200"><Crown size={16}/> {state.profile.streak} يوم متواصل</span>
          </div>
          <div className="mt-7 max-w-xl">
            <p className="text-sm font-semibold text-cyan-200">تعلم الإسباني… بأنك تعيشه</p>
            <h1 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">عالمك الإسباني<br/><span className="bg-gradient-to-l from-cyan-200 via-violet-200 to-pink-200 bg-clip-text text-transparent">مليان حكايات ومغامرات</span></h1>
            <p className="mt-3 max-w-md text-sm leading-7 text-slate-300">استكشف مدن جديدة، قابل شخصيات، حل ألغاز، وخلي كل كلمة تتعلمها تفتح لك تجربة مختلفة.</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3"><div className="text-2xl font-black">{completed.length}/4</div><div className="text-xs text-slate-300">مهمات مكتملة</div></div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3"><div className="text-2xl font-black">{doneXp}</div><div className="text-xs text-slate-300">XP من العالم</div></div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3"><div className="text-2xl font-black">{state.profile.xp}</div><div className="text-xs text-slate-300">إجمالي نقاطك</div></div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => { setTab("missions"); setActive(MISSIONS.find(m => !completed.includes(m.id)) ?? MISSIONS[0]); setChoice(null); }} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black text-slate-900 transition hover:-translate-y-0.5"><Compass size={17}/> ابدأ مغامرة <ArrowUpRight size={16}/></button>
            <button onClick={() => startChat("carlos", "cafe")} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"><MessageCircle size={17}/> قابل كارلوس</button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div><h2 className="text-xl font-black">استكشف العالم</h2><p className="text-sm text-muted">كل مدينة لها قصص ومهام وشخصيات</p></div>
        <div className="flex rounded-xl border border-sand bg-surface p-1">
          <button onClick={() => setTab("map")} className={cn("rounded-lg px-3 py-2 text-xs font-extrabold", tab === "map" ? "bg-ink text-paper" : "text-muted")}>الخريطة</button>
          <button onClick={() => setTab("missions")} className={cn("rounded-lg px-3 py-2 text-xs font-extrabold", tab === "missions" ? "bg-ink text-paper" : "text-muted")}>المهمات</button>
        </div>
      </div>

      {tab === "map" ? <div className="grid gap-3 sm:grid-cols-3">{DESTINATIONS.map((d, i) => <button type="button" key={d.name} onClick={() => { setTab("missions"); setActive(MISSIONS[i]); setChoice(null); }} className="group relative overflow-hidden rounded-3xl border border-sand bg-surface p-4 text-start transition hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-xl"><div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-br", ["from-orange-400/20 to-rose-400/5","from-sky-400/20 to-cyan-400/5","from-emerald-400/20 to-teal-400/5"][i])}/><div className="relative"><div className="flex items-center justify-between"><span className="text-5xl">{d.icon}</span><MapPin className="text-muted" size={18}/></div><div className="mt-7 text-lg font-black">{d.name}</div><div className="text-xs text-muted">{d.country} · {d.tag}</div><div className="mt-3 text-xs font-semibold text-muted">{d.detail}</div><div className="mt-4 flex items-center justify-between text-xs font-extrabold text-violet-500"><span>استكشف المدينة</span><ChevronLeft size={16}/></div></div></button>)}</div> : <div className="grid gap-3 sm:grid-cols-2">{MISSIONS.map((m) => <button key={m.id} onClick={() => { setActive(m); setChoice(null); }} className={cn("rounded-3xl border border-sand bg-surface p-4 text-start transition hover:-translate-y-0.5 hover:shadow-lg", completed.includes(m.id) && "border-emerald-500/40")}><div className={cn("flex h-24 items-center justify-between rounded-2xl bg-gradient-to-br px-5",m.color)}><span className="text-5xl">{m.icon}</span>{completed.includes(m.id) ? <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-black text-white"><Check size={13} className="inline"/> تمت</span> : <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-black">{m.level}</span>}</div><div className="mt-3 text-lg font-black">{m.title}</div><div className="mt-1 text-xs text-muted">{m.place}</div><div className="mt-3 flex items-center justify-between text-xs font-bold"><span className="text-muted">{m.description}</span><span className="shrink-0 text-amber-600">+{m.xp} XP</span></div></button>)}</div>}

      {active ? <div ref={missionPanelRef} className="scroll-mt-24 rounded-3xl border border-violet-400/30 bg-surface p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3"><div><span className="text-xs font-black uppercase tracking-widest text-violet-500">MISSION BRIEF</span><h3 className="mt-1 text-xl font-black">{active.icon} {active.title}</h3><p className="mt-1 text-sm text-muted">{active.description}</p></div><button onClick={() => setActive(null)} className="rounded-full border border-sand px-3 py-1 text-xs font-bold">إغلاق</button></div>
        <div className="mt-5 rounded-2xl bg-[#111827] p-4 text-white"><div className="text-xs font-bold text-cyan-200">اسمع وافهم الموقف</div><p className="mt-2 text-lg font-bold" dir="ltr">{active.prompt}</p><button onClick={() => { if (typeof window !== "undefined" && "speechSynthesis" in window) { const u = new SpeechSynthesisUtterance(active.prompt); u.lang = "es-ES"; window.speechSynthesis.speak(u); } }} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold"><AudioLines size={15}/> استمع للنطق</button></div>
        <p className="mt-4 text-sm font-extrabold">اختار الرد الأنسب:</p>
        <div className="mt-2 grid gap-2">{active.answers.map((a,i)=><button key={a} onClick={()=>setChoice(i)} className={cn("rounded-xl border p-3 text-start text-sm font-bold transition",choice===i?"border-violet-500 bg-violet-500/10":"border-sand bg-paper hover:border-violet-300")} dir="auto">{a}</button>)}</div>
        {choice !== null ? <div className={cn("mt-3 rounded-xl p-3 text-sm font-bold",choice===active.correct?"bg-emerald-500/10 text-emerald-700":"bg-amber-500/10 text-amber-700")}>{choice===active.correct ? "¡Excelente! إجابة صحيحة. كده أنت جاهز تكمل." : "قريب! جرّب تاني أو استخدم التلميح."}<div className="mt-1 font-normal">{active.hint}</div></div> : null}
        <div className="mt-4 flex flex-wrap gap-2"><Btn disabled={choice!==active.correct || completed.includes(active.id)} onClick={finish}>{completed.includes(active.id) ? "المهمة مكتملة" : "تأكيد وإكمال المهمة"}</Btn><button onClick={()=>startChat(active.id==="cafe"?"carlos":active.id==="market"?"sofia":"lucia",active.id==="cafe"?"cafe":undefined)} className="inline-flex items-center gap-2 rounded-xl border border-sand px-4 py-2 text-sm font-bold"><MessageCircle size={16}/> تدرب مع شخصية</button></div>
        {completed.includes(active.id) ? <p className="mt-3 flex items-center gap-2 text-sm font-extrabold text-emerald-600"><Trophy size={17}/> أحسنت! سجلنا إكمال المهمة في جلسة العالم دي.</p> : null}
      </div> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={() => go("stories")} className="flex items-center gap-3 rounded-2xl border border-sand bg-surface p-4 text-start hover:border-violet-400"><span className="rounded-xl bg-violet-500/10 p-3 text-violet-500"><BookOpen/></span><span className="flex-1"><b className="block">قصص تفاعلية</b><small className="text-muted">ادخل حكاية واختر مسارها</small></span><ChevronLeft size={18}/></button>
        <button onClick={() => go("characters")} className="flex items-center gap-3 rounded-2xl border border-sand bg-surface p-4 text-start hover:border-violet-400"><span className="rounded-xl bg-cyan-500/10 p-3 text-cyan-600"><MessageCircle/></span><span className="flex-1"><b className="block">قابل شخصيات جديدة</b><small className="text-muted">محادثات وتمثيل أدوار</small></span><ChevronLeft size={18}/></button>
      </div>
      <p className="text-center text-xs text-muted">تجربة Hola World التجريبية · تقدم المهمات هنا محلي داخل الجلسة، ولا يضيف XP إلى حسابك بعد.</p>
    </div>
  );
}
