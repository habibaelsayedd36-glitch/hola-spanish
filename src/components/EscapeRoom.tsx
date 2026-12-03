"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, DoorOpen, KeyRound, Lightbulb, LockKeyhole, Mic, MicOff, Sparkles, Trophy } from "lucide-react";
import { useApp } from "./AppShell";
import { isSpeechSupported, listenOnce, speak } from "@/lib/audio";

type Puzzle = { prompt: string; hint: string; options: string[]; answer: number; explain: string };
type Room = { id: string; title: string; subtitle: string; icon: string; lesson: string; teach: { es: string; ar: string; note: string }[]; puzzles: Puzzle[] };
const ROOMS: Room[] = [
 { id:"cafe", title:"سرّ المقهى", subtitle:"اطلبي مشروبك وافهمي الرد", icon:"☕", lesson:"في المقهى هنستخدم صيغة مهذبة للطلب: Quisiera = أودّ / أريد، وpor favor = من فضلك.", teach:[{es:"Quisiera un café, por favor.",ar:"أودّ قهوة من فضلك.",note:"Quisiera صيغة مهذبة للطلب."},{es:"¿Cuánto cuesta?",ar:"بكام؟",note:"Cuánto للسؤال عن الكمية أو السعر."}], puzzles:[
 {prompt:"النادل بيسألك: ¿Qué desea? — تردّي: أودّ قهوة من فضلك.",hint:"ابدئي بـ Quisiera.",options:["Quisiera un café, por favor.","Soy un café.","Dónde está café?"],answer:0,explain:"Quisiera = أودّ، وun café = قهوة، وpor favor = من فضلك."},
 {prompt:"عايزة تسألي عن السعر. تختاري إيه؟",hint:"السؤال عن السعر يبدأ بـ ¿Cuánto cuesta...?",options:["¿Cómo te llamas?","¿Cuánto cuesta?","¿Dónde vives?"],answer:1,explain:"¿Cuánto cuesta? معناها: بكام؟ أو كم سعره؟"},
 {prompt:"الباريستا قال: ¿Algo más? يعني هل تريدين شيئًا آخر؟",hint:"للرفض بأدب قولي لا، شكرًا.",options:["No, gracias.","Hasta mañana.","Me llamo Ana."],answer:0,explain:"No, gracias = لا، شكرًا. إجابة طبيعية ومهذبة."}
 ]},
 { id:"station", title:"المحطة المفقودة", subtitle:"اسألي عن الاتجاهات وافهمي الإجابة", icon:"🚉", lesson:"للسؤال عن مكان استخدمي ¿Dónde está...? = أين يوجد؟ وللاتجاهات: a la derecha يمين، a la izquierda شمال.", teach:[{es:"¿Dónde está la estación?",ar:"أين المحطة؟",note:"Dónde = أين، está = يوجد."},{es:"Sigue todo recto.",ar:"استمر إلى الأمام.",note:"Todo recto = على طول."}], puzzles:[
 {prompt:"تبحثين عن محطة القطار. اسألي: أين المحطة؟",hint:"ابدئي بـ ¿Dónde está...?",options:["¿Dónde está la estación?","¿Cuánto cuesta la estación?","Soy la estación."],answer:0,explain:"¿Dónde está la estación? = أين محطة القطار؟"},
 {prompt:"قال لك الشخص: Gira a la derecha. تروحي فين؟",hint:"Derecha تعني اليمين.",options:["شمال","يمين","إلى الخلف"],answer:1,explain:"A la derecha = إلى اليمين، وa la izquierda = إلى اليسار."},
 {prompt:"عايزة تقولي: شكرًا على مساعدتك.",hint:"Gracias تعني شكرًا.",options:["Gracias por tu ayuda.","Quiero una mesa.","No entiendo nada."],answer:0,explain:"Gracias por tu ayuda = شكرًا على مساعدتك."}
 ]},
 { id:"museum", title:"لغز المتحف", subtitle:"افهمي الوصف وافتحي الخزنة", icon:"🏛️", lesson:"هنستخدم ser للوصف الثابت: es grande = هو كبير، وhay للتعبير عن وجود شيء: hay un mapa = توجد خريطة.", teach:[{es:"El museo es grande.",ar:"المتحف كبير.",note:"Es من فعل ser للوصف."},{es:"Hay una llave aquí.",ar:"يوجد مفتاح هنا.",note:"Hay تعني يوجد / توجد."}], puzzles:[
 {prompt:"عايزة تقولي: المتحف كبير.",hint:"استخدمي es مع الصفة grande.",options:["El museo es grande.","El museo hay grande.","El museo está un grande."],answer:0,explain:"Es grande تركيب صحيح لوصف المتحف: هو كبير."},
 {prompt:"أي جملة معناها: توجد خريطة هنا؟",hint:"Hay = يوجد / توجد.",options:["Soy un mapa.","Hay un mapa aquí.","Tengo mapa grande."],answer:1,explain:"Hay un mapa aquí = توجد خريطة هنا."},
 {prompt:"الحارس يقول: Busca la llave. ما المطلوب؟",hint:"Llave تعني مفتاح.",options:["ابحثي عن المفتاح","افتحي النافذة","اخرجي من المتحف"],answer:0,explain:"Busca = ابحث، وla llave = المفتاح."}
 ]}
];
export default function EscapeRoom(){
 const {go}=useApp();
 const [roomIndex,setRoomIndex]=useState(0);
 const [entered,setEntered]=useState(false);
 const [step,setStep]=useState(-1);
 const [teachIndex,setTeachIndex]=useState(0);
 const [speechPassed,setSpeechPassed]=useState(false);
 const [speechListening,setSpeechListening]=useState(false);
 const [speechMessage,setSpeechMessage]=useState("");
 const [manualSpeechText,setManualSpeechText]=useState("");
 const speechStop=useRef<{stop:()=>void}|null>(null);
 const [choice,setChoice]=useState<number|null>(null);
 const [opened,setOpened]=useState<string[]>([]);
 const [openedLoaded,setOpenedLoaded]=useState(false);
 useEffect(()=>{
  try {
   const saved=window.localStorage.getItem("hola_escape_opened_v1");
   if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setOpened(parsed.filter((id):id is string=>ROOMS.some(room=>room.id===id)));}
  } catch {}
  setOpenedLoaded(true);
 },[]);
 useEffect(()=>{
  if(!openedLoaded)return;
  try {window.localStorage.setItem("hola_escape_opened_v1",JSON.stringify(opened));} catch {}
 },[opened,openedLoaded]);
 useEffect(()=>()=>speechStop.current?.stop(),[]);
 const [showHint,setShowHint]=useState(false);
 const room=ROOMS[roomIndex];
 const puzzle=room.puzzles[step];
 const teachingDone=teachIndex>=room.teach.length;
 const completed=opened.includes(room.id);
 const total=opened.length;
 const normalizeSpeech=(value:string)=>value.toLocaleLowerCase("es").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[¿?¡!,.;:]/g,"").replace(/\\s+/g," ").trim();
 const practiceSpeak=()=>{
  if(!isSpeechSupported()){setSpeechMessage("المتصفح الحالي مش بيدعم تحويل الكلام لنص. على iPhone استخدمي زر الإملاء في لوحة المفاتيح، أو افتحيه في متصفح يدعم التعرف على الصوت.");return;}
  setSpeechMessage("بسمعك… قولي الجملة بالإسباني بصوت واضح.");
  setSpeechListening(true);setSpeechPassed(false);
  speechStop.current?.stop();
  speechStop.current=listenOnce((alternatives)=>{
   const target=normalizeSpeech(room.teach[teachIndex].es).split(" ");
   const best=alternatives.map(v=>{const words=normalizeSpeech(v).split(" ");return target.filter(w=>words.includes(w)).length/Math.max(target.length,1);}).sort((a,b)=>b-a)[0]??0;
   if(best>=0.7){setSpeechPassed(true);setSpeechMessage("سمعت الجملة بشكل قريب جدًا من المطلوب 👏 تقدري تنتقلي للخطوة اللي بعدها.");}
   else{setSpeechMessage("سمعت محاولة، بس في كلمات ناقصة. اسمعي النطق مرة تانية وجرّبي أبطأ.");}
  },(msg)=>{setSpeechMessage(msg);setSpeechListening(false);},()=>setSpeechListening(false));
  if(!speechStop.current)setSpeechListening(false);
 };
 const choose=(i:number)=>{if(choice!==null)return;setChoice(i);};
 const next=()=>{if(choice!==puzzle.answer)return;if(step>=room.puzzles.length-1){setOpened(v=>v.includes(room.id)?v:[...v,room.id]);setStep(-1);setTeachIndex(0);setSpeechPassed(false);setSpeechMessage("");setChoice(null);setEntered(false);}else{setStep(v=>v+1);setChoice(null);setShowHint(false);}};
 return <div className="hola-escape mx-auto max-w-6xl space-y-6 pb-8">
  <div className="relative overflow-hidden rounded-[2rem] bg-[#7f1d2b] p-6 text-white sm:p-9">
   <div className="absolute -left-10 -top-12 h-56 w-56 rounded-full bg-amber-300/10 blur-3xl"/>
   <div className="relative flex flex-wrap items-start justify-between gap-5">
    <div className="max-w-xl"><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-200/20 bg-white/10 px-3 py-1 text-xs font-bold text-amber-100"><Sparkles size={14}/> HOLA ESCAPE · LEARN BY SOLVING</div><h1 className="text-3xl font-black leading-tight sm:text-5xl">اتعلمي الإسباني… <span className="text-amber-300">وافتحي الغرفة!</span></h1><p className="mt-3 max-w-lg text-sm leading-7 text-white/70 sm:text-base">كل غرفة فيها درس صغير، أمثلة تسمعيها وتنطقيها بنفسك، تلميحات وألغاز. افهمي الأول، وبعدها استخدمي الإسباني عشان تلاقي المفتاح.</p></div>
    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center"><KeyRound className="mx-auto text-amber-300" size={28}/><div className="mt-2 text-3xl font-black">{total}/3</div><div className="text-xs text-white/60">غرف مفتوحة</div></div>
   </div>
   <div className="mt-7 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-amber-300 transition-all" style={{width:`${total/3*100}%`}}/></div>
  </div>
  {step===-1 && !entered ? <div className="grid gap-4 md:grid-cols-3">{ROOMS.map((r,i)=>{const done=opened.includes(r.id);return <button key={r.id} onClick={()=>{setRoomIndex(i);setStep(-1);setTeachIndex(0);setSpeechPassed(false);setSpeechMessage("");setManualSpeechText("");setChoice(null);setShowHint(false);setEntered(true);}} className={`group rounded-3xl border p-5 text-start transition hover:-translate-y-1 hover:shadow-xl ${roomIndex===i?"border-amber-500 bg-amber-50/70 dark:bg-amber-950/20":"border-sand bg-surface"}`}><div className="flex items-center justify-between"><span className="text-4xl">{r.icon}</span>{done?<CheckCircle2 className="text-amber-500"/>:<LockKeyhole className="text-muted"/>}</div><div className="mt-5 text-xs font-black tracking-widest text-amber-700">ROOM 0{i+1}</div><h2 className="mt-1 text-xl font-black">{r.title}</h2><p className="mt-1 text-sm text-muted">{r.subtitle}</p><div className="mt-5 flex items-center justify-between text-xs font-bold"><span>{done?"تم فتح الغرفة":`درس + ${r.puzzles.length} ألغاز`}</span><span className="text-amber-700">{done?"إعادة اللعب":"ادخلي الغرفة ←"}</span></div></button>})}</div>:
  <div className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
   <section className="rounded-3xl border border-sand bg-surface p-5 sm:p-6"><button onClick={()=>{setStep(-1);setTeachIndex(0);setSpeechPassed(false);setSpeechMessage("");setEntered(false);setChoice(null);}} className="mb-5 flex items-center gap-2 text-sm font-bold text-muted"><ArrowLeft size={16}/> كل الغرف</button><div className="text-5xl">{room.icon}</div><div className="mt-4 text-xs font-black tracking-widest text-amber-700">ROOM 0{roomIndex+1} · MINI LESSON</div><h2 className="mt-1 text-2xl font-black">{room.title}</h2><p className="mt-2 text-sm text-muted">{room.lesson}</p><div className="mt-5 rounded-2xl bg-paper p-4"><div className="mb-3 flex items-center justify-between text-xs font-black text-amber-800"><span>خطوة {Math.min(teachIndex+1,room.teach.length)} من {room.teach.length}</span><span>{teachingDone?"الدرس اكتمل":"نتعلم واحدة واحدة"}</span></div>{!teachingDone?<><div className="mb-3 h-1.5 overflow-hidden rounded-full bg-amber-100"><div className="h-full rounded-full bg-amber-600" style={{width:(teachIndex+1)/room.teach.length*100+"%"}}/></div><div className="text-xl font-black text-amber-800" dir="ltr">{room.teach[teachIndex].es}</div><div className="mt-2 text-sm font-bold">{room.teach[teachIndex].ar}</div><div className="mt-2 text-sm leading-6 text-muted">{room.teach[teachIndex].note}</div><div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>speak(room.teach[teachIndex].es,{rate:0.78,force:true})} className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-black text-amber-900">▶ اسمعي المثال</button>{isSpeechSupported()?<button onClick={practiceSpeak} disabled={speechListening} className="inline-flex items-center gap-2 rounded-xl bg-[#a51f2d] px-3 py-2 text-xs font-black text-white disabled:opacity-60">{speechListening?<MicOff size={15}/>:<Mic size={15}/>} {speechListening?"بسمعك…":"دورك تقوليها"}</button>:null}</div>{!isSpeechSupported()?<div className="mt-3 space-y-2"><label className="block text-xs font-bold text-muted">استخدمي إملاء لوحة مفاتيح الآيفون هنا لو حابة تجربي النطق</label><input dir="auto" lang="es" value={manualSpeechText} onChange={(event)=>{const value=event.target.value;setManualSpeechText(value);const targetWords=normalizeSpeech(room.teach[teachIndex].es).split(" ").filter(Boolean);const heardWords=normalizeSpeech(value).split(" ").filter(Boolean);const score=targetWords.length?targetWords.filter(word=>heardWords.includes(word)).length/targetWords.length:0;setSpeechPassed(score>=0.7);setSpeechMessage(score>=0.7?"الإملاء التقط معظم الجملة. تقدري تكملي.":"لسه فيه كلمات ناقصة. جرّبي الإملاء تاني أو كمّلي من غير تقييم صوتي.");}} placeholder="اضغطي الميكروفون في لوحة المفاتيح وقولي الجملة بالإسباني" className="w-full rounded-xl border border-sand bg-surface px-3 py-2 text-sm"/></div>:null}{speechMessage?<div className={`mt-3 rounded-xl p-3 text-xs leading-6 ${speechPassed?"bg-amber-50 text-amber-900":"bg-amber-50 text-amber-950"}`}>{speechMessage}</div>:<p className="mt-2 text-xs text-muted">اسمعيها الأول، وبعدها قولي نفس الجملة في الميكروفون. مش هنعدّي للخطوة اللي بعدها غير لما نجرب النطق.</p>}<button onClick={()=>{speechStop.current?.stop();setSpeechListening(false);setSpeechPassed(true);setSpeechMessage("تقدري تكملي من غير تقييم صوتي في الجلسة دي.");}} className="mt-3 w-full rounded-xl border border-sand bg-surface px-3 py-2 text-xs font-bold text-muted">كمّلي من غير اختبار الميكروفون</button><div className="mt-4 flex gap-2"><button disabled={teachIndex===0} onClick={()=>{setTeachIndex(v=>Math.max(0,v-1));setSpeechPassed(false);setSpeechMessage("");}} className="flex-1 rounded-xl border border-sand px-3 py-2 text-sm font-bold disabled:opacity-40">السابق</button><button disabled={!speechPassed} onClick={()=>{setTeachIndex(v=>Math.min(room.teach.length,v+1));setSpeechPassed(false);setSpeechMessage("");setManualSpeechText("");}} className="flex-1 rounded-xl bg-[#a51f2d] px-3 py-2 text-sm font-black text-white disabled:opacity-40">{teachIndex===room.teach.length-1?"خلصت الدرس":"فهمت ونطقتها، التالي"}</button></div></>:<><div className="font-black text-amber-900">ممتاز! خلصتي شرح الغرفة.</div><p className="mt-2 text-sm text-muted">دلوقتي نبدأ التحدي ونستخدم اللي اتعلمتيه.</p><button onClick={()=>setStep(0)} className="mt-4 w-full rounded-xl bg-[#a51f2d] px-4 py-3 font-black text-white">ابدئي حل الألغاز</button></>}</div></section>
   <section className="rounded-3xl border border-sand bg-surface p-5 sm:p-7"><div className="flex items-center justify-between"><span className="text-xs font-black tracking-widest text-muted">THE ESCAPE CHALLENGE</span><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">{step<0?"الدرس":`لغز ${step+1} من ${room.puzzles.length}`}</span></div>
    {step<0?<div className="flex min-h-[350px] flex-col items-center justify-center text-center"><div className="text-7xl">🧠</div><div className="mt-4 text-xs font-black tracking-widest text-amber-700">تعلم تفاعلي قبل التحدي</div><h3 className="mt-2 text-2xl font-black">{teachingDone?"الدرس خلص — جاهزة للتطبيق؟":"خدي وقتك في فهم كل خطوة"}</h3><p className="mt-3 max-w-sm text-sm leading-7 text-muted">{teachingDone?"راجعي الخطوات من الكارت اللي جنبك، وبعدها ابدئي الألغاز.":"مش هنفتح التحدي غير لما تخلصي كل أمثلة الدرس واحدة واحدة. اسمعي الجملة، وبعدها لازم تقوليها في الميكروفون عشان تفتحي الخطوة التالية."}</p><div className="mt-5 rounded-2xl border border-sand bg-paper p-4 text-sm font-bold">{teachingDone?"كل المفاهيم اتشرحت.":"الخطوة الحالية: "+(teachIndex+1)+" من "+room.teach.length}</div></div>:<><div className="mt-8 rounded-2xl bg-paper p-5"><div className="text-xs font-bold text-muted">المهمة الحالية</div><h3 className="mt-2 text-xl font-black leading-relaxed">{puzzle.prompt}</h3></div><div className="mt-4 space-y-3">{puzzle.options.map((o,i)=><button key={o} onClick={()=>choose(i)} disabled={choice!==null} className={`w-full rounded-2xl border-2 p-4 text-start text-sm font-bold transition ${choice===i?(i===puzzle.answer?"border-amber-500 bg-amber-50 text-amber-950":"border-rose-400 bg-rose-50 text-rose-950"):"border-sand bg-surface hover:border-amber-400"}`}><span className="me-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-paper">{String.fromCharCode(65+i)}</span>{o}</button>)}</div><div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>setShowHint(v=>!v)} className="rounded-xl border border-sand px-3 py-2 text-xs font-bold"><Lightbulb size={14} className="me-1 inline"/> تلميح</button>{showHint?<p className="w-full rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{puzzle.hint}</p>:null}</div>{choice!==null?<div className={`mt-4 rounded-2xl p-4 ${choice===puzzle.answer?"bg-amber-50 text-amber-950":"bg-rose-50 text-rose-950"}`}><div className="font-black">{choice===puzzle.answer?"إجابة صحيحة!":"مش بالضبط — راجعي الشرح وحاولي تاني."}</div><p className="mt-1 text-sm leading-6">{puzzle.explain}</p><button onClick={()=>{if(choice===puzzle.answer)next();else setChoice(null);}} className="mt-3 rounded-xl bg-[#a51f2d] px-4 py-2 text-sm font-black text-white">{choice===puzzle.answer?(step===2?"افتحي الباب":"اللغز التالي"):"حاولي مرة أخرى"}</button></div>:null}</>}
   </section>
  </div>}
  {entered&&step===-1&&opened.includes(room.id)?<div className="rounded-3xl border border-amber-300/40 bg-amber-50 p-4 text-center text-amber-950"><Trophy className="mx-auto" size={26}/><b className="mt-2 block">الغرفة دي اتفتحت قبل كده!</b><span className="text-sm">ممكن تعيديها للتدريب وتثبيت الكلمات.</span></div>:null}
  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted"><span className="flex items-center gap-2"><BookOpen size={15}/> التعلّم يسبق الاختبار — مش مجرد تخمين.</span><button onClick={()=>go("path")} className="font-bold underline">العودة للرئيسية</button></div>
 </div>;
}
