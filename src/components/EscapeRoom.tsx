"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, BookOpen, Check, CheckCircle2, ChevronLeft, DoorOpen, KeyRound,
  Lightbulb, LockKeyhole, Mic, MicOff, Sparkles, Trophy, Volume2
} from "lucide-react";
import { useApp } from "./AppShell";
import { isSpeechSupported, listenOnce, speak, stopSpeaking } from "@/lib/audio";

type Puzzle = { prompt: string; hint: string; options: string[]; answer: number; explain: string };
type Room = {
  id: string; title: string; subtitle: string; icon: string; lesson: string;
  teach: { es: string; ar: string; note: string }[]; puzzles: Puzzle[];
};

const ROOMS: Room[] = [
  {
    id: "cafe", title: "سرّ المقهى", subtitle: "اطلبي مشروبك وافهمي الرد", icon: "☕",
    lesson: "مهمتك إنك تطلبي حاجة بأدب وتفهمي أسئلة الباريستا.",
    teach: [
      { es: "Quisiera un café, por favor.", ar: "أودّ قهوة من فضلك.", note: "Quisiera طريقة مهذبة لطلب شيء." },
      { es: "¿Cuánto cuesta?", ar: "بكام؟", note: "بنستخدمها لما نسأل عن السعر." }
    ],
    puzzles: [
      { prompt: "النادل بيسألك: ¿Qué desea؟ وإنتِ عايزة تقولي: أودّ قهوة من فضلك.", hint: "ابدئي بـ Quisiera.", options: ["Quisiera un café, por favor.", "Soy un café.", "Dónde está café?"], answer: 0, explain: "Quisiera معناها أودّ، وpor favor معناها من فضلك." },
      { prompt: "عايزة تسألي عن السعر. تختاري إيه؟", hint: "السؤال عن السعر يبدأ بـ ¿Cuánto cuesta...?", options: ["¿Cómo te llamas?", "¿Cuánto cuesta?", "¿Dónde vives?"], answer: 1, explain: "¿Cuánto cuesta? معناها: بكام؟ أو كم سعره؟" },
      { prompt: "الباريستا قال: ¿Algo más؟ وعايزة ترفضي بأدب.", hint: "قولي: لا، شكرًا.", options: ["No, gracias.", "Hasta mañana.", "Me llamo Ana."], answer: 0, explain: "No, gracias = لا، شكرًا. رد طبيعي ومهذب." }
    ]
  },
  {
    id: "station", title: "المحطة المفقودة", subtitle: "اسألي عن الطريق واتبعي الإشارات", icon: "🚉",
    lesson: "مهمتك توصلي للمحطة عن طريق سؤال الناس عن الاتجاهات.",
    teach: [
      { es: "¿Dónde está la estación?", ar: "أين المحطة؟", note: "Dónde معناها أين، وestá معناها يوجد." },
      { es: "Sigue todo recto.", ar: "كمّل على طول.", note: "Todo recto معناها إلى الأمام مباشرة." }
    ],
    puzzles: [
      { prompt: "بتدوري على محطة القطار. اسألي: أين المحطة؟", hint: "ابدئي بـ ¿Dónde está...?", options: ["¿Dónde está la estación?", "¿Cuánto cuesta la estación?", "Soy la estación."], answer: 0, explain: "¿Dónde está la estación? = أين محطة القطار؟" },
      { prompt: "حد قالك: Gira a la derecha. تلفّي فين؟", hint: "Derecha معناها اليمين.", options: ["شمال", "يمين", "للخلف"], answer: 1, explain: "A la derecha = إلى اليمين." },
      { prompt: "عايزة تقولي: شكرًا على مساعدتك.", hint: "Gracias معناها شكرًا.", options: ["Gracias por tu ayuda.", "Quiero una mesa.", "No entiendo nada."], answer: 0, explain: "Gracias por tu ayuda = شكرًا على مساعدتك." }
    ]
  },
  {
    id: "museum", title: "لغز المتحف", subtitle: "افهمي الوصف وافتحي الخزنة", icon: "🏛️",
    lesson: "مهمتك تكتشفي مكان المفتاح من خلال وصف الأشياء الموجودة في المتحف.",
    teach: [
      { es: "El museo es grande.", ar: "المتحف كبير.", note: "بنستخدم es من فعل ser للوصف." },
      { es: "Hay una llave aquí.", ar: "يوجد مفتاح هنا.", note: "Hay معناها يوجد أو توجد." }
    ],
    puzzles: [
      { prompt: "عايزة تقولي: المتحف كبير.", hint: "استخدمي es مع الصفة grande.", options: ["El museo es grande.", "El museo hay grande.", "El museo está un grande."], answer: 0, explain: "Es grande تركيب صحيح لوصف المتحف." },
      { prompt: "أي جملة معناها: توجد خريطة هنا؟", hint: "Hay = يوجد أو توجد.", options: ["Soy un mapa.", "Hay un mapa aquí.", "Tengo mapa grande."], answer: 1, explain: "Hay un mapa aquí = توجد خريطة هنا." },
      { prompt: "الحارس قال: Busca la llave. إيه المطلوب؟", hint: "Llave معناها مفتاح.", options: ["ابحثي عن المفتاح", "افتحي النافذة", "اخرجي من المتحف"], answer: 0, explain: "Busca = ابحثي، وla llave = المفتاح." }
    ]
  }
];

const normalizeSpeech = (value: string) =>
  value.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!,.;:]/g, "").replace(/\s+/g, " ").trim();

export default function EscapeRoom() {
  const { go } = useApp();
  const [roomIndex, setRoomIndex] = useState(0);
  const [entered, setEntered] = useState(false);
  const [step, setStep] = useState(-1);
  const [teachIndex, setTeachIndex] = useState(0);
  const [speechPassed, setSpeechPassed] = useState(false);
  const [speechListening, setSpeechListening] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [manualSpeechText, setManualSpeechText] = useState("");
  const speechStop = useRef<{ stop: () => void } | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [opened, setOpened] = useState<string[]>([]);
  const [openedLoaded, setOpenedLoaded] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("hola_escape_opened_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setOpened(parsed.filter((id): id is string => ROOMS.some((room) => room.id === id)));
      }
    } catch {}
    setOpenedLoaded(true);
  }, []);
  useEffect(() => {
    if (!openedLoaded) return;
    try { window.localStorage.setItem("hola_escape_opened_v1", JSON.stringify(opened)); } catch {}
  }, [opened, openedLoaded]);
  useEffect(() => () => { speechStop.current?.stop(); stopSpeaking(); }, []);

  const room = ROOMS[roomIndex];
  const puzzle = room.puzzles[step];
  const teachingDone = teachIndex >= room.teach.length;
  const total = opened.length;

  const resetRoom = () => {
    speechStop.current?.stop();
    setSpeechListening(false);
    setStep(-1); setTeachIndex(0); setSpeechPassed(false);
    setSpeechMessage(""); setManualSpeechText(""); setChoice(null);
    setShowHint(false); setEntered(false);
  };

  const practiceSpeak = () => {
    if (!isSpeechSupported()) {
      setSpeechMessage("التعرف على الصوت مش متاح في المتصفح ده. تقدري تستخدمي إملاء لوحة المفاتيح أو تكمّلي من غير تقييم صوتي.");
      return;
    }
    setSpeechMessage("بسمعك… قولي الجملة بالإسباني.");
    setSpeechListening(true); setSpeechPassed(false);
    speechStop.current?.stop();
    speechStop.current = listenOnce((alternatives) => {
      const target = normalizeSpeech(room.teach[teachIndex].es).split(" ");
      const best = alternatives.map((value) => {
        const words = normalizeSpeech(value).split(" ");
        return target.filter((word) => words.includes(word)).length / Math.max(target.length, 1);
      }).sort((a, b) => b - a)[0] ?? 0;
      if (best >= 0.7) {
        setSpeechPassed(true);
        setSpeechMessage("حلو! التقطت معظم الجملة. نكمّل؟");
      } else {
        setSpeechMessage("فيه كلمات ما اتسمعتش بوضوح. اسمعيها تاني وجربي براحة.");
      }
    }, (message) => setSpeechMessage(message), () => setSpeechListening(false));
    if (!speechStop.current) setSpeechListening(false);
  };

  const choose = (index: number) => { if (choice === null) setChoice(index); };
  const next = () => {
    if (choice !== puzzle.answer) return;
    if (step >= room.puzzles.length - 1) {
      setOpened((current) => current.includes(room.id) ? current : [...current, room.id]);
      resetRoom();
    } else {
      setStep((current) => current + 1);
      setChoice(null); setShowHint(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="relative overflow-hidden rounded-[2rem] border border-[#30364a] bg-[#171c2d] p-6 text-white shadow-[0_24px_70px_rgba(20,27,45,.18)] sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#e9b949]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#c83b49]/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-extrabold tracking-[.16em] text-[#f3cf78]">
              <Sparkles size={14} /> HOLA · ADVENTURE MODE
            </div>
            <h1 className="mt-5 text-3xl font-black leading-tight sm:text-5xl">كل باب وراه <span className="text-[#f3cf78]">حكاية بالإسباني</span></h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-white/65 sm:text-base">
              ادخلي أماكن جديدة، اتعلمي التعبيرات اللي هتحتاجيها، واجمعي المفاتيح بحل المواقف.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-bold text-white/70">
              <span className="inline-flex items-center gap-2"><BookOpen size={15} /> شرح قبل اللعب</span>
              <span className="h-1 w-1 rounded-full bg-[#f3cf78]" />
              <span className="inline-flex items-center gap-2"><KeyRound size={15} /> 3 مفاتيح لاكتشافها</span>
            </div>
          </div>
          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-[2rem] border border-white/10 bg-white/[0.06] shadow-inner sm:h-44 sm:w-44">
            <div className="absolute inset-3 rounded-[1.5rem] border border-dashed border-[#f3cf78]/35" />
            <div className="text-6xl sm:text-7xl">🗝️</div>
            <div className="absolute -bottom-3 rounded-full border border-[#f3cf78]/30 bg-[#242b40] px-4 py-1.5 text-xs font-black text-[#f3cf78]">{total} / {ROOMS.length} مفتاح</div>
          </div>
        </div>
        <div className="relative mt-8 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-[#c83b49] via-[#e9b949] to-[#f3cf78] transition-all" style={{ width: `${(total / ROOMS.length) * 100}%` }} />
        </div>
      </header>

      {!entered ? (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div><p className="text-xs font-black tracking-[.16em] text-[#b18a35]">اختاري مغامرتك</p><h2 className="mt-1 text-2xl font-black text-ink">إلى أين نذهب اليوم؟</h2></div>
            <span className="text-xs font-bold text-muted">{ROOMS.length} مغامرات قصيرة</span>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {ROOMS.map((item, index) => {
              const done = opened.includes(item.id);
              const palettes = [
                "from-[#fff1df] to-[#f9dfc7]",
                "from-[#e7efff] to-[#d7e0f7]",
                "from-[#f0e9fb] to-[#e4d9f3]"
              ];
              return (
                <button key={item.id} onClick={() => { setRoomIndex(index); setStep(-1); setTeachIndex(0); setSpeechPassed(false); setSpeechMessage(""); setManualSpeechText(""); setChoice(null); setShowHint(false); setEntered(true); }}
                  className="group relative overflow-hidden rounded-[1.7rem] border border-sand bg-surface p-4 text-start shadow-[0_8px_30px_rgba(38,34,50,.05)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(38,34,50,.12)]">
                  <div className={`relative flex h-36 items-center justify-center overflow-hidden rounded-[1.25rem] bg-gradient-to-br ${palettes[index]} dark:from-[#303247] dark:to-[#292d40]`}>
                    <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full border border-white/50" />
                    <div className="absolute -bottom-12 -left-4 h-32 w-32 rounded-full border border-white/50" />
                    <span className="relative text-6xl drop-shadow-sm transition duration-300 group-hover:scale-110">{item.icon}</span>
                    <span className="absolute left-3 top-3 rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-black tracking-widest text-[#3b3440]">CHAPTER 0{index + 1}</span>
                    {done ? <span className="absolute right-3 top-3 rounded-full bg-[#1f805d] p-1.5 text-white"><Check size={14}/></span> : null}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <h3 className="text-xl font-black text-ink">{item.title}</h3>
                    <span className="text-xs font-bold text-muted">{done ? "مكتملة" : `${item.puzzles.length} ألغاز`}</span>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-muted">{item.subtitle}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-sand pt-3 text-xs font-extrabold">
                    <span className={done ? "text-[#1f805d]" : "text-[#ad7e25]"}>{done ? "افتحيها من جديد" : "ابدئي المغامرة"}</span>
                    <ChevronLeft size={17} className="text-muted transition group-hover:-translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button onClick={resetRoom} className="inline-flex items-center gap-2 rounded-full border border-sand bg-surface px-4 py-2 text-sm font-bold text-muted transition hover:border-[#d7b45d]"><ArrowLeft size={16}/> كل المغامرات</button>
            <div className="flex items-center gap-2 text-xs font-black text-muted"><span className="text-[#b18a35]">CHAPTER 0{roomIndex + 1}</span><span>·</span><span>{room.title}</span></div>
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[.9fr_1.1fr]">
            <section className="overflow-hidden rounded-[1.7rem] border border-sand bg-surface shadow-[0_10px_35px_rgba(38,34,50,.05)]">
              <div className="relative overflow-hidden bg-[#20263a] p-5 text-white">
                <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full border border-white/10" />
                <div className="relative flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-4xl">{room.icon}</div>
                  <div><p className="text-[10px] font-black tracking-[.16em] text-[#f3cf78]">YOUR MISSION</p><h2 className="mt-1 text-xl font-black">{room.title}</h2><p className="mt-1 text-xs text-white/65">{room.subtitle}</p></div>
                </div>
              </div>
              <div className="p-5">
                <p className="text-sm leading-7 text-muted">{room.lesson}</p>
                <div className="mt-5 flex items-center justify-between text-xs font-black">
                  <span className="text-ink">تجهيز المهمة</span>
                  <span className="text-[#ad7e25]">{Math.min(teachIndex + 1, room.teach.length)} / {room.teach.length}</span>
                </div>
                <div className="mt-2 flex gap-1.5">{room.teach.map((_, index) => <div key={index} className={`h-1.5 flex-1 rounded-full ${index < teachIndex || teachingDone ? "bg-[#d4a83e]" : "bg-sand"}`} />)}</div>
                {!teachingDone ? (
                  <div className="mt-5 rounded-2xl border border-sand bg-paper p-4">
                    <p className="text-[10px] font-black tracking-[.14em] text-[#ad7e25]">عبارة لازم تعرفيها</p>
                    <p className="mt-3 text-2xl font-black leading-relaxed text-ink" dir="ltr">{room.teach[teachIndex].es}</p>
                    <p className="mt-2 text-base font-bold text-ink">{room.teach[teachIndex].ar}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{room.teach[teachIndex].note}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => speak(room.teach[teachIndex].es, { rate: 0.82, force: true })} className="inline-flex items-center gap-2 rounded-full bg-[#20263a] px-4 py-2.5 text-xs font-extrabold text-white"><Volume2 size={15}/> اسمعي النطق</button>
                      {isSpeechSupported() ? <button onClick={practiceSpeak} disabled={speechListening} className="inline-flex items-center gap-2 rounded-full bg-[#a92e3b] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">{speechListening ? <MicOff size={15}/> : <Mic size={15}/>} {speechListening ? "بسمعك…" : "جرّبي النطق"}</button> : null}
                    </div>
                    {!isSpeechSupported() ? (
                      <div className="mt-4">
                        <label className="text-xs font-bold text-muted">استخدمي إملاء لوحة المفاتيح بالإسباني لو حابة</label>
                        <input dir="auto" lang="es" value={manualSpeechText} onChange={(event) => {
                          const value = event.target.value; setManualSpeechText(value);
                          const target = normalizeSpeech(room.teach[teachIndex].es).split(" ").filter(Boolean);
                          const heard = normalizeSpeech(value).split(" ").filter(Boolean);
                          const score = target.length ? target.filter((word) => heard.includes(word)).length / target.length : 0;
                          setSpeechPassed(score >= 0.7);
                          setSpeechMessage(score >= 0.7 ? "تمام، الإملاء التقط معظم الجملة." : "لسه فيه كلمات ناقصة. جرّبي تاني أو تخطّي التدريب.");
                        }} placeholder="اضغطي ميكروفون الكيبورد وقولي الجملة" className="mt-2 w-full rounded-xl border border-sand bg-surface px-3 py-3 text-sm outline-none focus:border-[#d4a83e]" />
                      </div>
                    ) : null}
                    {speechMessage ? <p className={`mt-3 rounded-xl px-3 py-2.5 text-xs leading-6 ${speechPassed ? "bg-[#e8f5ed] text-[#236744]" : "bg-[#fff4e4] text-[#8c5b16]"}`}>{speechMessage}</p> : null}
                    <button onClick={() => { speechStop.current?.stop(); setSpeechListening(false); setSpeechPassed(true); setSpeechMessage("تمام، نكمّل من غير تقييم للنطق."); }} className="mt-3 text-xs font-bold text-muted underline underline-offset-4">تخطي تجربة النطق</button>
                    <div className="mt-5 flex gap-2">
                      <button disabled={teachIndex === 0} onClick={() => { setTeachIndex((v) => Math.max(0, v - 1)); setSpeechPassed(false); setSpeechMessage(""); setManualSpeechText(""); }} className="flex-1 rounded-xl border border-sand px-3 py-3 text-sm font-bold text-muted disabled:opacity-40">السابق</button>
                      <button disabled={!speechPassed} onClick={() => { setTeachIndex((v) => Math.min(room.teach.length, v + 1)); setSpeechPassed(false); setSpeechMessage(""); setManualSpeechText(""); }} className="flex-1 rounded-xl bg-[#20263a] px-3 py-3 text-sm font-black text-white disabled:opacity-40">{teachIndex === room.teach.length - 1 ? "جاهزة للتحدي" : "العبارة التالية"}</button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl bg-[#eaf5ee] p-4 text-[#205d42]">
                    <div className="flex items-center gap-2 font-black"><CheckCircle2 size={18}/> المهمة جاهزة</div>
                    <p className="mt-1 text-sm leading-6">خلصنا التعلم. دلوقتي استخدمي العبارات عشان تحلي الألغاز.</p>
                    <button onClick={() => setStep(0)} className="mt-3 w-full rounded-xl bg-[#205d42] px-4 py-3 text-sm font-black text-white">ابدئي التحدي <DoorOpen size={16} className="ms-1 inline"/></button>
                  </div>
                )}
              </div>
            </section>

            <section className="min-h-[520px] overflow-hidden rounded-[1.7rem] border border-sand bg-surface shadow-[0_10px_35px_rgba(38,34,50,.05)]">
              <div className="flex items-center justify-between gap-3 border-b border-sand px-5 py-4">
                <div><p className="text-[10px] font-black tracking-[.16em] text-[#ad7e25]">THE ESCAPE ROOM</p><h3 className="mt-1 font-black text-ink">المشهد والتحدي</h3></div>
                <div className="rounded-full bg-[#20263a] px-3 py-1.5 text-xs font-black text-white">{step < 0 ? "قبل البداية" : `لغز ${step + 1} / ${room.puzzles.length}`}</div>
              </div>
              {step < 0 ? (
                <div className="flex min-h-[440px] flex-col items-center justify-center p-7 text-center">
                  <div className="relative flex h-36 w-36 items-center justify-center rounded-[2.2rem] bg-gradient-to-br from-[#fff1d4] to-[#f3dfad] shadow-inner"><div className="absolute inset-3 rounded-[1.7rem] border border-[#d5b45d]/50"/><span className="text-6xl">{room.icon}</span></div>
                  <p className="mt-6 text-[10px] font-black tracking-[.18em] text-[#ad7e25]">READY WHEN YOU ARE</p>
                  <h3 className="mt-2 text-2xl font-black text-ink">{teachingDone ? "وقت حل الألغاز!" : "كل حاجة بتبدأ بخطوة"}</h3>
                  <p className="mt-2 max-w-sm text-sm leading-7 text-muted">{teachingDone ? "العبارات اتشرحت. ابدئي التحدي وافتحي الباب بالمفتاح." : "اتعلمي العبارات من الكارت اللي جنبك. أول ما تخلصي، التحدي هيفتح."}</p>
                  <div className="mt-5 flex items-center gap-2 rounded-full border border-sand px-4 py-2 text-xs font-bold text-muted"><KeyRound size={14} className="text-[#b18a35]"/> {room.puzzles.length} ألغاز بينك وبين المفتاح</div>
                </div>
              ) : (
                <div className="p-5 sm:p-7">
                  <div className="rounded-[1.4rem] bg-[#20263a] p-5 text-white">
                    <div className="flex items-center justify-between text-xs font-bold text-white/60"><span>المهمة الحالية</span><span className="text-[#f3cf78]">LOCKED DOOR</span></div>
                    <h3 className="mt-3 text-xl font-black leading-8">{puzzle.prompt}</h3>
                  </div>
                  <div className="mt-5 space-y-3">
                    {puzzle.options.map((option, index) => {
                      const selected = choice === index;
                      const correct = index === puzzle.answer;
                      const revealed = choice !== null;
                      return (
                        <button key={option} onClick={() => choose(index)} disabled={revealed}
                          className={`flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-start text-sm font-bold transition ${selected ? (correct ? "border-[#27845e] bg-[#eaf5ee] text-[#205d42]" : "border-[#c84a56] bg-[#fff0f0] text-[#9c2634]") : revealed && correct ? "border-[#27845e] bg-[#eaf5ee] text-[#205d42]" : "border-sand bg-paper text-ink hover:border-[#d4a83e]"}`}>
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/80 text-xs font-black text-muted">{String.fromCharCode(65 + index)}</span>
                          <span className="flex-1" dir={/[a-zA-Z]/.test(option) ? "ltr" : "auto"}>{option}</span>
                          {revealed && correct ? <CheckCircle2 size={18}/> : null}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4">
                    <button onClick={() => setShowHint((value) => !value)} className="inline-flex items-center gap-2 rounded-full border border-sand px-4 py-2 text-xs font-bold text-muted"><Lightbulb size={15} className="text-[#b18a35]"/> تلميح صغير</button>
                    {showHint ? <p className="mt-3 rounded-xl bg-[#fff6e5] p-3 text-sm leading-6 text-[#77551b]">{puzzle.hint}</p> : null}
                  </div>
                  {choice !== null ? (
                    <div className={`mt-5 rounded-2xl p-4 ${choice === puzzle.answer ? "bg-[#eaf5ee] text-[#205d42]" : "bg-[#fff0f0] text-[#9c2634]"}`}>
                      <div className="font-black">{choice === puzzle.answer ? "ممتاز! الباب قرب يفتح." : "مش دي الإجابة، نجرب تاني."}</div>
                      <p className="mt-1 text-sm leading-6">{puzzle.explain}</p>
                      <button onClick={() => { if (choice === puzzle.answer) next(); else setChoice(null); }} className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#20263a] px-5 py-3 text-sm font-black text-white">
                        {choice === puzzle.answer ? (step === room.puzzles.length - 1 ? "افتحي الباب وخدي المفتاح" : "اللغز التالي") : "حاولي مرة تانية"} <ChevronLeft size={16}/>
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </section>
          </div>
          {opened.includes(room.id) && step === -1 ? <div className="rounded-2xl border border-[#c5dfcf] bg-[#eaf5ee] p-4 text-center text-[#205d42]"><Trophy className="mx-auto" size={24}/><p className="mt-2 font-black">المفتاح ده معاكي بالفعل!</p><p className="mt-1 text-sm">تقدري تعيدي المغامرة للتدريب.</p></div> : null}
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4 text-xs text-muted">
        <span className="inline-flex items-center gap-2"><LockKeyhole size={14}/> اتعلمي الأول، وبعدها افتحي الأبواب.</span>
        <button onClick={() => go("path")} className="font-bold underline underline-offset-4">العودة للمسار</button>
      </footer>
    </div>
  );
}
