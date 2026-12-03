"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, AudioLines, BookOpen, Check, ChevronLeft, Compass, Crown, MapPin, MessageCircle, Sparkles, Trophy } from "lucide-react";
import { useApp } from "./AppShell";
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
  const [selectedCity, setSelectedCity] = useState(0);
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

      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1 text-xs font-black text-violet-600"><Sparkles size={14}/> HOLA WORLD</span>
            <h1 className="mt-2 text-3xl font-black">العالم الإسباني</h1>
            <p className="mt-1 text-sm text-muted">اختاري وجهتك وابدئي مغامرتك من قلب المدينة</p>
          </div>
          <div className="flex gap-2">
            <div className="rounded-2xl border border-sand bg-surface px-3 py-2 text-center"><div className="text-xl font-black">{completed.length}/4</div><div className="text-[11px] text-muted">مهمات</div></div>
            <div className="rounded-2xl border border-sand bg-surface px-3 py-2 text-center"><div className="text-xl font-black">{doneXp}</div><div className="text-[11px] text-muted">XP العالم</div></div>
            <div className="rounded-2xl border border-sand bg-surface px-3 py-2 text-center"><div className="flex items-center gap-1 text-xl font-black"><Crown size={15} className="text-amber-500"/>{state.profile.streak}</div><div className="text-[11px] text-muted">سلسلة الأيام</div></div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div><h2 className="text-lg font-black">خريطة المغامرات</h2><p className="text-xs text-muted">اضغطي على أي مدينة لعرض أماكنها ومهماتها</p></div>
          <div className="flex rounded-xl border border-sand bg-surface p-1">
            <button type="button" onClick={() => setTab("map")} className={cn("rounded-lg px-3 py-2 text-xs font-extrabold", tab === "map" ? "bg-ink text-paper" : "text-muted")}>الخريطة</button>
            <button type="button" onClick={() => setTab("missions")} className={cn("rounded-lg px-3 py-2 text-xs font-extrabold", tab === "missions" ? "bg-ink text-paper" : "text-muted")}>كل المهمات</button>
          </div>
        </div>

        {tab === "map" ? <>
          <div className="relative isolate min-h-[390px] overflow-hidden rounded-[2rem] border border-[#244d48] bg-[#102d2a] p-4 text-white shadow-xl sm:min-h-[470px] sm:p-6">
            <div className="pointer-events-none absolute inset-0 opacity-50" style={{backgroundImage:"radial-gradient(#8cc9a4 0.8px, transparent 0.8px)",backgroundSize:"18px 18px"}}/>
            <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl"/>
            <div className="pointer-events-none absolute -bottom-24 -right-12 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"/>
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div><div className="text-xs font-bold tracking-[0.2em] text-emerald-200">YOUR SPANISH JOURNEY</div><div className="mt-1 text-lg font-black">أوروبا وأمريكا اللاتينية</div></div>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold text-emerald-100">3 وجهات مفتوحة</span>
            </div>
            <svg aria-hidden="true" viewBox="0 0 700 390" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
              <path d="M115 260 C190 210 210 120 325 135 S490 205 585 100" fill="none" stroke="#a7e6c3" strokeWidth="3" strokeDasharray="7 10" opacity=".75"/>
              <path d="M95 300 C180 330 230 280 325 135" fill="none" stroke="#a7e6c3" strokeWidth="1.5" strokeDasharray="3 9" opacity=".35"/>
              <path d="M65 80 C150 20 235 45 285 80 S430 40 505 65" fill="none" stroke="#d0e8d7" strokeWidth="1" opacity=".12"/>
              <path d="M60 330 C160 280 230 360 350 320 S550 300 650 345" fill="none" stroke="#d0e8d7" strokeWidth="1" opacity=".12"/>
              <circle cx="325" cy="135" r="72" fill="#6dbb91" opacity=".06"/><circle cx="115" cy="260" r="62" fill="#6dbb91" opacity=".06"/><circle cx="585" cy="100" r="70" fill="#6dbb91" opacity=".06"/>
            </svg>
            <div className="absolute inset-0 z-20">
              <button type="button" onClick={() => setSelectedCity(0)} className={cn("absolute left-[42%] top-[26%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition",selectedCity===0?"scale-110":"opacity-80 hover:scale-105")}>
                <span className={cn("flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-3xl shadow-xl",selectedCity===0?"border-amber-200 bg-amber-300 text-[#17342d]":"border-white/50 bg-white/15")}>🏙️</span>
                <span className="rounded-full bg-[#09221f]/90 px-3 py-1 text-xs font-black shadow-lg">مدريد</span>
                {selectedCity===0?<span className="h-2 w-2 animate-pulse rounded-full bg-amber-300"/>:null}
              </button>
              <button type="button" onClick={() => setSelectedCity(1)} className={cn("absolute left-[17%] top-[61%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition",selectedCity===1?"scale-110":"opacity-80 hover:scale-105")}>
                <span className={cn("flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-3xl shadow-xl",selectedCity===1?"border-amber-200 bg-amber-300 text-[#17342d]":"border-white/50 bg-white/15")}>🌊</span>
                <span className="rounded-full bg-[#09221f]/90 px-3 py-1 text-xs font-black shadow-lg">برشلونة</span>
                {selectedCity===1?<span className="h-2 w-2 animate-pulse rounded-full bg-amber-300"/>:null}
              </button>
              <button type="button" onClick={() => setSelectedCity(2)} className={cn("absolute right-[8%] top-[20%] flex translate-x-0 -translate-y-1/2 flex-col items-center gap-1 transition",selectedCity===2?"scale-110":"opacity-80 hover:scale-105")}>
                <span className={cn("flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-3xl shadow-xl",selectedCity===2?"border-amber-200 bg-amber-300 text-[#17342d]":"border-white/50 bg-white/15")}>🌮</span>
                <span className="rounded-full bg-[#09221f]/90 px-3 py-1 text-xs font-black shadow-lg">مكسيكو سيتي</span>
                {selectedCity===2?<span className="h-2 w-2 animate-pulse rounded-full bg-amber-300"/>:null}
              </button>
            </div>
            <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-[11px] text-emerald-100 backdrop-blur"><MapPin size={13}/> اختاري علامة المدينة على الخريطة</div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1.15fr_.85fr]">
            <div className="rounded-3xl border border-sand bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-4xl">{DESTINATIONS[selectedCity].icon}</span>
                <div><div className="text-xs font-bold text-violet-500">{DESTINATIONS[selectedCity].country}</div><h3 className="text-2xl font-black">{DESTINATIONS[selectedCity].name}</h3><p className="text-xs text-muted">{DESTINATIONS[selectedCity].tag}</p></div>
              </div>
              <p className="mt-4 text-sm leading-6 text-muted">{DESTINATIONS[selectedCity].detail}. استكشفي المكان وتعلمي تعبيرات هتحتاجيها في مواقف حقيقية.</p>
              <button type="button" onClick={() => {setTab("missions");setActive(MISSIONS[selectedCity]);setChoice(null);}} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-black text-paper transition hover:opacity-90">ادخلي المدينة <ArrowUpRight size={16}/></button>
            </div>
            <div className="rounded-3xl border border-sand bg-surface p-5">
              <div className="flex items-center justify-between"><h3 className="font-black">مهمة مقترحة</h3><span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-black text-amber-600">+{MISSIONS[selectedCity].xp} XP</span></div>
              <div className="mt-4 text-4xl">{MISSIONS[selectedCity].icon}</div>
              <h4 className="mt-2 text-lg font-black">{MISSIONS[selectedCity].title}</h4>
              <p className="mt-1 text-xs leading-5 text-muted">{MISSIONS[selectedCity].description}</p>
              <button type="button" onClick={() => {setTab("missions");setActive(MISSIONS[selectedCity]);setChoice(null);}} className="mt-4 text-sm font-extrabold text-violet-600">ابدئي المهمة <ChevronLeft size={15} className="inline"/></button>
            </div>
          </div>
        </> : <div className="grid gap-3 sm:grid-cols-2">{MISSIONS.map((m) => <button type="button" key={m.id} onClick={() => { setActive(m); setChoice(null); }} className={cn("rounded-3xl border border-sand bg-surface p-4 text-start transition hover:-translate-y-0.5 hover:shadow-lg", completed.includes(m.id) && "border-emerald-500/40")}><div className={cn("flex h-24 items-center justify-between rounded-2xl bg-gradient-to-br px-5",m.color)}><span className="text-5xl">{m.icon}</span>{completed.includes(m.id) ? <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-black text-white"><Check size={13} className="inline"/> تمت</span> : <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-black">{m.level}</span>}</div><div className="mt-3 text-lg font-black">{m.title}</div><div className="mt-1 text-xs text-muted">{m.place}</div><div className="mt-3 flex items-center justify-between gap-2 text-xs font-bold"><span className="text-muted">{m.description}</span><span className="shrink-0 text-amber-600">+{m.xp} XP</span></div></button>)}</div>}
      </div>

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
