"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, AudioLines, Camera, Mic, Move3D, Volume2 } from "lucide-react";
import { useApp } from "./AppShell";

const WorldScene = dynamic(() => import("./WorldScene"), { ssr: false, loading: () => <div className="flex h-full items-center justify-center bg-[#17231f] text-white"><div className="text-center"><div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-white"/><p className="font-bold">بنجهّز شوارع مدريد...</p></div></div> });
type Mode = "first" | "third";
type CharacterId = "carlos" | "sofia" | "lucia";
const PEOPLE: Record<CharacterId,{name:string;role:string;hello:string;answer:string;phrase:string}> = {
 carlos:{name:"كارلوس",role:"صاحب مقهى",hello:"¡Hola! Bienvenida a Madrid. ¿Qué te apetece tomar?",answer:"¡Perfecto! Un café con leche. ¿Algo más?",phrase:"Quisiera un café con leche, por favor."},
 sofia:{name:"صوفيا",role:"من سكان الحي",hello:"¡Buenas! ¿Buscas algún lugar interesante por aquí?",answer:"¡Claro! Sigue recto y encontrarás una plaza muy bonita.",phrase:"¿Puedes recomendarme un lugar bonito?"},
 lucia:{name:"لوسيا",role:"بائعة في السوق",hello:"¡Hola! Hoy tenemos fruta fresca. ¿Qué necesitas?",answer:"¡Muy buena elección! Son tres euros el kilo.",phrase:"¿Cuánto cuestan las naranjas?"}
};
export default function WorldHub(){
 const {go,state}=useApp(); const [mode,setMode]=useState<Mode>("third"); const [move,setMove]=useState({x:0,y:0}); const [person,setPerson]=useState<CharacterId>("carlos"); const [dialogue,setDialogue]=useState(false); const [heard,setHeard]=useState(""); const [reply,setReply]=useState(""); const [listening,setListening]=useState(false); const [guide,setGuide]=useState(true);
 const speak=useCallback((text:string)=>{if(typeof window==="undefined"||!("speechSynthesis" in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="es-ES";u.rate=.92;window.speechSynthesis.speak(u);},[]);
 const selectPerson=useCallback((id:CharacterId)=>{setPerson(id);setDialogue(true);setHeard("");setReply("");},[]);
 const listen=()=>{type R={lang:string;interimResults:boolean;onresult:((e:{results:{0:{0:{transcript:string}}}})=>void)|null;onerror:(()=>void)|null;onend:(()=>void)|null;start:()=>void};const w=window as Window&{SpeechRecognition?:new()=>R;webkitSpeechRecognition?:new()=>R};const C=w.SpeechRecognition||w.webkitSpeechRecognition;if(!C){setReply("المتصفح لا يدعم التعرف على الكلام. استخدمي زر الجملة المقترحة.");return;}const r=new C();r.lang="es-ES";r.interimResults=false;r.onresult=e=>{setHeard(e.results[0][0].transcript);setReply("¡Muy bien! سمعنا نطقك. اختاري جملة تانية أو اسمعي رد الشخصية.");setListening(false);};r.onerror=()=>{setListening(false);setReply("ملقطناش الصوت بوضوح. جرّبي تاني.");};r.onend=()=>setListening(false);setListening(true);r.start();};
 useEffect(()=>{const keys=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"]);const down=(e:KeyboardEvent)=>{if(!keys.has(e.key))return;e.preventDefault();const k=e.key.toLowerCase();setMove({x:Number(k==="d"||e.key==="ArrowRight")-Number(k==="a"||e.key==="ArrowLeft"),y:Number(k==="w"||e.key==="ArrowUp")-Number(k==="s"||e.key==="ArrowDown")});};const up=(e:KeyboardEvent)=>{if(keys.has(e.key))setMove({x:0,y:0});};window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[]);
 const control=(x:number,y:number)=>(e:{preventDefault:()=>void})=>{e.preventDefault();setMove({x,y});};
 const stop=()=>setMove({x:0,y:0});
 return <div className="relative h-full min-h-[520px] w-full overflow-hidden bg-[#17231f] text-white">
  <WorldScene cameraMode={mode} move={move} onSelectCharacter={selectPerson}/>
  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between bg-gradient-to-b from-black/65 to-transparent p-3 sm:p-5">
   <div className="pointer-events-auto flex items-center gap-2"><button onClick={()=>go("path")} aria-label="العودة" className="rounded-full border border-white/20 bg-black/35 p-2.5"><ArrowLeft size={19}/></button><div><div className="text-[10px] font-black tracking-[.24em] text-emerald-200">HOLA WORLD · ESPAÑA</div><div className="text-lg font-black">مدريد <span className="text-xs font-medium text-white/65">— الحي القديم</span></div></div></div>
   <div className="rounded-full border border-white/15 bg-black/35 px-3 py-2 text-xs font-bold backdrop-blur"><span className="mr-1 text-emerald-300">●</span> عالم تجريبي · {state.profile.streak} يوم</div>
  </div>
  <div className="absolute right-3 top-24 z-10 flex flex-col gap-2 sm:right-5">
   <button onClick={()=>setMode("third")} className={`rounded-xl border px-3 py-2 text-xs font-bold backdrop-blur ${mode==="third"?"border-emerald-300 bg-emerald-400/20":"border-white/15 bg-black/35"}`}><Camera size={14} className="ml-1 inline"/> من الخلف</button>
   <button onClick={()=>setMode("first")} className={`rounded-xl border px-3 py-2 text-xs font-bold backdrop-blur ${mode==="first"?"border-emerald-300 bg-emerald-400/20":"border-white/15 bg-black/35"}`}><Move3D size={14} className="ml-1 inline"/> من العين</button>
  </div>
  {guide?<div className="absolute left-3 top-24 z-10 max-w-[205px] rounded-2xl border border-white/15 bg-black/45 p-3 text-xs leading-5 text-white/85 backdrop-blur sm:left-5"><button onClick={()=>setGuide(false)} className="float-left">×</button><b className="block text-emerald-200">استكشفي مدريد</b>استخدمي WASD أو الأسهم، أو أزرار الحركة على الموبايل. اضغطي على أي شخصية لمقابلتها.</div>:null}
  <div className="absolute bottom-4 left-4 z-20 flex flex-col items-center gap-1 sm:bottom-6 sm:left-6">
   <button onPointerDown={control(0,1)} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop} className="h-11 w-11 rounded-xl border border-white/20 bg-black/40 text-xl">↑</button>
   <div className="flex gap-1">{[[-1,0,"←"],[0,-1,"↓"],[1,0,"→"]].map(([x,y,label])=><button key={label} onPointerDown={control(Number(x),Number(y))} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop} className="h-11 w-11 rounded-xl border border-white/20 bg-black/40 text-xl">{label}</button>)}</div>
  </div>
  <button onClick={()=>{setDialogue(true);speak(PEOPLE[person].phrase);}} className="absolute bottom-5 right-4 z-20 flex items-center gap-2 rounded-full border border-white/20 bg-[#153e32]/90 px-4 py-3 text-sm font-black shadow-xl"><AudioLines size={17}/> تكلّمي بالإسباني</button>
  {dialogue?<div className="absolute inset-x-3 bottom-20 z-30 mx-auto max-w-lg rounded-3xl border border-white/15 bg-[#101a18]/95 p-4 shadow-2xl backdrop-blur-xl sm:bottom-24 sm:p-5">
   <div className="flex items-start justify-between"><div><div className="text-[10px] font-black tracking-[.2em] text-emerald-300">CONVERSACIÓN</div><div className="mt-1 text-lg font-black">{PEOPLE[person].name} <span className="text-xs font-medium text-white/50">· {PEOPLE[person].role}</span></div></div><button onClick={()=>setDialogue(false)} className="rounded-full bg-white/10 px-3 py-1 text-sm">إغلاق</button></div>
   <p className="mt-3 text-sm leading-6" dir="ltr">{PEOPLE[person].hello}</p>
   <div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>speak(PEOPLE[person].hello)} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold"><Volume2 size={14} className="ml-1 inline"/> اسمعه</button><button onClick={listen} className="rounded-xl bg-emerald-400/20 px-3 py-2 text-xs font-bold text-emerald-100"><Mic size={14} className="ml-1 inline"/>{listening?" بسمعك...":" ردّي بصوتك"}</button><button onClick={()=>{setHeard(PEOPLE[person].phrase);setReply(PEOPLE[person].answer);speak(PEOPLE[person].answer);}} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">جرّبي جملة مقترحة</button></div>
   {heard?<div className="mt-3 rounded-xl bg-white/5 p-3 text-sm"><span className="text-emerald-300">إنتِ قلتي:</span> {heard}</div>:null}{reply?<div className="mt-2 rounded-xl bg-emerald-400/10 p-3 text-sm leading-6">{reply}</div>:null}
  </div>:null}
  <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-full border border-white/10 bg-black/30 px-4 py-2 text-[10px] font-bold text-white/60 sm:block">W A S D · TAP A CHARACTER TO MEET</div>
 </div>;
}
