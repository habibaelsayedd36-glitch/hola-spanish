"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, AudioLines, Camera, Mic, Move3D, Volume2, X } from "lucide-react";
import { useApp } from "./AppShell";

const WorldScene = dynamic(() => import("./WorldScene"), { ssr:false, loading:()=><div className="flex h-full items-center justify-center bg-[#17231f] text-white"><div className="text-center"><div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-emerald-300"/><p className="font-bold">بنجهّز شوارع مدريد...</p></div></div> });
type Mode="first"|"third"; type CharacterId="carlos"|"sofia"|"lucia";
const PEOPLE:Record<CharacterId,{name:string;role:string;hello:string;answer:string;phrase:string}>={
 carlos:{name:"كارلوس",role:"صاحب مقهى",hello:"¡Hola! Bienvenida a Madrid. ¿Qué te apetece tomar?",answer:"¡Perfecto! Un café con leche. ¿Algo más?",phrase:"Quisiera un café con leche, por favor."},
 sofia:{name:"صوفيا",role:"من سكان الحي",hello:"¡Buenas! ¿Buscas algún lugar interesante por aquí?",answer:"¡Claro! Sigue recto y encontrarás una plaza muy bonita.",phrase:"¿Puedes recomendarme un lugar bonito?"},
 lucia:{name:"لوسيا",role:"بائعة في السوق",hello:"¡Hola! Hoy tenemos fruta fresca. ¿Qué necesitas?",answer:"¡Muy buena elección! Son tres euros el kilo.",phrase:"¿Cuánto cuestan las naranjas?"}
};
export default function WorldHub(){
 const {go,state}=useApp(); const [mode,setMode]=useState<Mode>("third"); const [move,setMove]=useState({x:0,y:0});
 const [person,setPerson]=useState<CharacterId>("carlos"); const [dialogue,setDialogue]=useState(false);
 const [heard,setHeard]=useState(""); const [reply,setReply]=useState(""); const [listening,setListening]=useState(false);
 const [guide,setGuide]=useState(true); const pad=useRef<HTMLDivElement>(null);
 const speak=useCallback((value:string)=>{if(!("speechSynthesis" in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(value);u.lang="es-ES";u.rate=.92;window.speechSynthesis.speak(u);},[]);
 const selectPerson=useCallback((id:CharacterId)=>{setPerson(id);setDialogue(true);setHeard("");setReply("");},[]);
 const updatePad=(e:PointerEvent<HTMLDivElement>)=>{const r=e.currentTarget.getBoundingClientRect();const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const radius=r.width*.34;const length=Math.max(1,Math.hypot(dx,dy));const scale=Math.min(1,radius/length);setMove({x:dx*scale/radius,y:-dy*scale/radius});};
 const releasePad=()=>setMove({x:0,y:0});
 const listen=()=>{type Recognition={lang:string;interimResults:boolean;onresult:((e:{results:{0:{0:{transcript:string}}}})=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;start:()=>void};const w=window as Window&{SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};const C=w.SpeechRecognition||w.webkitSpeechRecognition;if(!C){setReply("المتصفح لا يدعم التعرف على الكلام. استخدمي الجملة المقترحة.");return;}const r=new C();r.lang="es-ES";r.interimResults=false;r.onresult=e=>{setHeard(e.results[0][0].transcript);setReply("¡Muy bien! سمعنا نطقك. جرّبي تكملي الحوار.");setListening(false);};r.onerror=()=>{setListening(false);setReply("ملقطناش الصوت بوضوح. جرّبي تاني.");};r.onend=()=>setListening(false);setListening(true);r.start();};
 useEffect(()=>{const down=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if(!["w","a","s","d"].includes(k))return;e.preventDefault();setMove({x:Number(k==="d")-Number(k==="a"),y:Number(k==="w")-Number(k==="s")});};const up=(e:KeyboardEvent)=>{if(["w","a","s","d"].includes(e.key.toLowerCase()))setMove({x:0,y:0});};window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[]);
 return <div className="relative h-full min-h-[100dvh] w-full overflow-hidden bg-[#17231f] text-white">
  <WorldScene cameraMode={mode} move={move} onSelectCharacter={selectPerson}/>
  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between bg-gradient-to-b from-black/70 via-black/25 to-transparent p-4 sm:p-6">
   <div className="pointer-events-auto flex items-center gap-3"><button onClick={()=>go("path")} aria-label="العودة" className="rounded-full border border-white/20 bg-black/35 p-3 backdrop-blur"><ArrowLeft size={19}/></button><div><div className="text-[10px] font-black tracking-[.25em] text-emerald-200">HOLA WORLD · ESPAÑA</div><div className="text-xl font-black">مدريد <span className="text-xs font-medium text-white/65">/ الحي القديم</span></div></div></div>
   <div className="rounded-full border border-white/15 bg-black/35 px-3 py-2 text-xs font-bold backdrop-blur"><span className="mr-1 text-emerald-300">●</span> {state.profile.streak} يوم متواصل</div>
  </div>
  <div className="absolute right-4 top-24 z-10 flex flex-col gap-2">
   <button onClick={()=>setMode("third")} className={`rounded-xl border px-3 py-2.5 text-xs font-bold shadow-lg backdrop-blur ${mode==="third"?"border-emerald-300 bg-emerald-400/25":"border-white/15 bg-black/45"}`}><Camera size={14} className="ml-1 inline"/> من الخلف</button>
   <button onClick={()=>setMode("first")} className={`rounded-xl border px-3 py-2.5 text-xs font-bold shadow-lg backdrop-blur ${mode==="first"?"border-emerald-300 bg-emerald-400/25":"border-white/15 bg-black/45"}`}><Move3D size={14} className="ml-1 inline"/> من العين</button>
  </div>
  {guide?<div className="absolute left-4 top-24 z-10 max-w-[220px] rounded-2xl border border-white/15 bg-[#101a18]/80 p-3 text-xs leading-5 text-white/85 shadow-xl backdrop-blur"><button onClick={()=>setGuide(false)} aria-label="إغلاق" className="float-left rounded-full p-1"><X size={13}/></button><b className="block text-emerald-200">أهلاً بيكي في مدريد</b>حرّكي عصاية التحكم بالسحب. على الكمبيوتر استخدمي W A S D. قرّبي من الشخصيات واضغطي عليها لبدء الحوار.</div>:null}
  <div ref={pad} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);updatePad(e);}} onPointerMove={e=>{if(e.buttons===1)updatePad(e);}} onPointerUp={releasePad} onPointerCancel={releasePad} className="absolute bottom-7 left-5 z-20 flex h-32 w-32 touch-none items-center justify-center rounded-full border border-white/25 bg-black/25 shadow-[inset_0_0_30px_#0008,0_8px_35px_#0006] backdrop-blur-md sm:bottom-9 sm:left-8 sm:h-36 sm:w-36">
   <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10"/><div className="pointer-events-none absolute h-14 w-14 rounded-full border border-white/30 bg-white/20 shadow-lg backdrop-blur-md"/><div className="pointer-events-none absolute text-[9px] font-black tracking-widest text-white/70">MOVE</div>
  </div>
  <button onClick={()=>{setDialogue(true);speak(PEOPLE[person].phrase);}} className="absolute bottom-8 right-4 z-20 flex items-center gap-2 rounded-full border border-emerald-200/30 bg-[#153e32]/95 px-4 py-3.5 text-sm font-black shadow-2xl"><AudioLines size={17}/> تكلّمي بالإسباني</button>
  {dialogue?<div className="absolute inset-x-3 bottom-24 z-30 mx-auto max-w-xl rounded-3xl border border-white/15 bg-[#101a18]/95 p-4 shadow-2xl backdrop-blur-xl sm:bottom-28 sm:p-5">
   <div className="flex items-start justify-between"><div><div className="text-[10px] font-black tracking-[.2em] text-emerald-300">CONVERSACIÓN</div><div className="mt-1 text-lg font-black">{PEOPLE[person].name} <span className="text-xs font-medium text-white/50">· {PEOPLE[person].role}</span></div></div><button onClick={()=>setDialogue(false)} className="rounded-full bg-white/10 p-2"><X size={16}/></button></div>
   <p className="mt-3 text-sm leading-6" dir="ltr">{PEOPLE[person].hello}</p>
   <div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>speak(PEOPLE[person].hello)} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold"><Volume2 size={14} className="ml-1 inline"/> اسمعه</button><button onClick={listen} className="rounded-xl bg-emerald-400/20 px-3 py-2 text-xs font-bold text-emerald-100"><Mic size={14} className="ml-1 inline"/>{listening?" بسمعك...":" ردّي بصوتك"}</button><button onClick={()=>{setHeard(PEOPLE[person].phrase);setReply(PEOPLE[person].answer);speak(PEOPLE[person].answer);}} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">جرّبي جملة مقترحة</button></div>
   {heard?<div className="mt-3 rounded-xl bg-white/5 p-3 text-sm"><span className="text-emerald-300">إنتِ قلتي:</span> {heard}</div>:null}{reply?<div className="mt-2 rounded-xl bg-emerald-400/10 p-3 text-sm leading-6">{reply}</div>:null}
  </div>:null}
  <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-full border border-white/10 bg-black/30 px-4 py-2 text-[10px] font-bold text-white/65 sm:block">W A S D · EXPLORE MADRID</div>
 </div>;
}