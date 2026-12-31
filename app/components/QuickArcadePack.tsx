"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Brain, Hand, Hash, RefreshCw, Swords, Zap } from "lucide-react";

type Mode = "reaction" | "memory" | "math" | "rps" | "tap";
const cardStyle: CSSProperties = { border:"1px solid #ffffff18", borderRadius:14, padding:16, background:"linear-gradient(145deg,#171327,#0e0b18)", color:"#f4efff" };
const buttonStyle: React.CSSProperties = { border:"1px solid #a78bfa55", borderRadius:9, padding:"10px 13px", background:"#7c4dcc", color:"#fff", fontWeight:700, cursor:"pointer" };
const muted: React.CSSProperties = { color:"#a99fba", fontSize:12, lineHeight:1.6 };
function shuffled<T,>(items:T[]){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}

export default function QuickArcadePack(){
 const [mode,setMode]=useState<Mode>("reaction");
 const [reaction,setReaction]=useState<"idle"|"waiting"|"ready"|"early"|"done">("idle");
 const [reactionStart,setReactionStart]=useState(0),[reactionTime,setReactionTime]=useState<number|null>(null);
 const reactionTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [deck,setDeck]=useState(()=>shuffled(["V","V","X","X","★","★","◆","◆"]).map((v,i)=>({id:i,value:v})));
 const [flipped,setFlipped]=useState<number[]>([]),[matched,setMatched]=useState<number[]>([]),[memoryMoves,setMemoryMoves]=useState(0);
 const [question,setQuestion]=useState({a:7,b:8,op:"+"}),[answer,setAnswer]=useState(""),[mathScore,setMathScore]=useState(0),[mathMessage,setMathMessage]=useState("Jawab soal secepat dan setepat mungkin.");
 const [rps,setRps]=useState(""),[rpsResult,setRpsResult]=useState("");
 const [tapTime,setTapTime]=useState(10),[tapCount,setTapCount]=useState(0),[tapRunning,setTapRunning]=useState(false);
 useEffect(()=>{if(!tapRunning)return;const timer=window.setInterval(()=>setTapTime(t=>{if(t<=1){setTapRunning(false);return 0;}return t-1;}),1000);return()=>window.clearInterval(timer);},[tapRunning]);
 useEffect(()=>()=>{if(reactionTimer.current)clearTimeout(reactionTimer.current);},[]);
 const modes=useMemo(()=>[{id:"reaction" as const,label:"Reaction Test",icon:Zap},{id:"memory" as const,label:"Memory Match",icon:Brain},{id:"math" as const,label:"Math Sprint",icon:Hash},{id:"rps" as const,label:"Batu Gunting Kertas",icon:Swords},{id:"tap" as const,label:"Tap Challenge",icon:Hand}],[]);
 function startReaction(){if(reactionTimer.current)clearTimeout(reactionTimer.current);setReaction("waiting");setReactionTime(null);reactionTimer.current=setTimeout(()=>{setReactionStart(Date.now());setReaction("ready");},900+Math.random()*2600);}
 function clickReaction(){if(reaction==="waiting"){if(reactionTimer.current)clearTimeout(reactionTimer.current);setReaction("early");}else if(reaction==="ready"){setReactionTime(Date.now()-reactionStart);setReaction("done");}}
 function resetMemory(){setDeck(shuffled(["V","V","X","X","★","★","◆","◆"]).map((v,i)=>({id:i,value:v})));setFlipped([]);setMatched([]);setMemoryMoves(0);}
 function flipCard(id:number){if(flipped.length===2||flipped.includes(id)||matched.includes(id))return;const next=[...flipped,id];setFlipped(next);if(next.length===2){setMemoryMoves(m=>m+1);const [a,b]=next.map(n=>deck.find(c=>c.id===n)?.value);if(a===b){setMatched(old=>[...old,...next]);setFlipped([]);}else setTimeout(()=>setFlipped([]),700);}}
 function nextQuestion(){const a=1+Math.floor(Math.random()*12),b=1+Math.floor(Math.random()*12),op=Math.random()>.5?"+":"×";setQuestion({a,b,op});setAnswer("");}
 function checkMath(){const expected=question.op==="+"?question.a+question.b:question.a*question.b;if(Number(answer)===expected){setMathScore(s=>s+1);setMathMessage("Benar! +1 poin.");nextQuestion();}else setMathMessage("Belum tepat, coba hitung lagi.");}
 function playRps(choice:string){const options=["Batu","Gunting","Kertas"];const cpu=options[Math.floor(Math.random()*3)];setRps(choice);setRpsResult(choice===cpu?"Seri! Komputer memilih "+cpu:((choice==="Batu"&&cpu==="Gunting")||(choice==="Gunting"&&cpu==="Kertas")||(choice==="Kertas"&&cpu==="Batu")?"Kamu menang!":"Komputer menang.")+" Komputer memilih "+cpu);}
 function startTap(){setTapCount(0);setTapTime(10);setTapRunning(true);}
 return <section className="section" style={{paddingTop:28}} id="quick-games">
  <div className="section-kicker">02 / QUICK ARCADE</div>
  <div className="section-heading"><div><h2>More ways to <span>play.</span></h2><p>Lima tantangan tambahan yang ringan, cepat, dan bisa dimainkan langsung di perangkatmu.</p></div><span className="count-pill"><Zap size={15}/> +5 MINI GAMES</span></div>
  <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:12,marginBottom:14}}>{modes.map(m=>{const Icon=m.icon;return <button key={m.id} type="button" onClick={()=>setMode(m.id)} style={{...buttonStyle,flex:"0 0 auto",background:mode===m.id?"#7c4dcc":"#191427",borderColor:mode===m.id?"#b99aff":"#ffffff20"}}><Icon size={14} style={{verticalAlign:"middle",marginRight:6}}/>{m.label}</button>;})}</div>
  <div style={{...cardStyle,minHeight:250}}>
   {mode==="reaction"&&<div style={{textAlign:"center"}}><h3>Reaction Test</h3><p style={muted}>Tekan tombol saat warnanya berubah menjadi hijau. Jangan terlalu cepat!</p><button type="button" onClick={reaction==="waiting"||reaction==="ready"?clickReaction:startReaction} style={{...buttonStyle,width:"min(100%,420px)",minHeight:125,margin:"18px auto",fontSize:18,background:reaction==="ready"?"#16834f":reaction==="waiting"?"#7c4dcc":reaction==="early"?"#8b354b":"#272039"}}>{reaction==="idle"?"MULAI TES":reaction==="waiting"?"TUNGGU...":reaction==="ready"?"KLIK SEKARANG!":reaction==="early"?"TERLALU CEPAT — COBA LAGI":(reactionTime??0)+" ms"}</button>{reaction==="done"&&<p style={muted}>Waktu reaksimu: <b>{reactionTime} ms</b>. Tekan tombol lagi untuk mengulang.</p>}</div>}
   {mode==="memory"&&<div style={{textAlign:"center"}}><h3>Memory Match</h3><p style={muted}>Temukan empat pasangan simbol yang sama. Langkah: {memoryMoves} · Pasangan: {matched.length/2}/4</p><div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:9,maxWidth:360,margin:"18px auto"}}>{deck.map(c=><button key={c.id} type="button" onClick={()=>flipCard(c.id)} disabled={matched.includes(c.id)} style={{aspectRatio:"1",borderRadius:10,border:"1px solid #a78bfa66",background:matched.includes(c.id)?"#204a39":flipped.includes(c.id)?"#422c68":"#211a32",color:"#fff",fontSize:24,cursor:"pointer"}}>{flipped.includes(c.id)||matched.includes(c.id)?c.value:"?"}</button>)}</div>{matched.length===8&&<b style={{color:"#8be3b5"}}>Selesai! Kamu menemukan semua pasangan.</b>}<p><button style={buttonStyle} onClick={resetMemory}><RefreshCw size={13}/> Ulangi</button></p></div>}
   {mode==="math"&&<div style={{textAlign:"center"}}><h3>Math Sprint</h3><p style={muted}>Selesaikan soal hitungan. Skor benar: {mathScore}</p><div style={{fontSize:34,fontWeight:800,margin:"20px 0"}}>{question.a} {question.op} {question.b} = ?</div><form onSubmit={e=>{e.preventDefault();checkMath();}} style={{display:"flex",gap:8,justifyContent:"center"}}><input inputMode="numeric" value={answer} onChange={e=>setAnswer(e.target.value)} aria-label="Jawaban matematika" style={{width:110,padding:11,borderRadius:8,border:"1px solid #ffffff30",background:"#0d0b16",color:"#fff"}}/><button style={buttonStyle}>Jawab</button></form><p style={muted}>{mathMessage}</p><button style={{...buttonStyle,background:"#211a32"}} onClick={()=>{setMathScore(0);setMathMessage("Mulai lagi!");nextQuestion();}}>Reset skor</button></div>}
   {mode==="rps"&&<div style={{textAlign:"center"}}><h3>Batu, Gunting, Kertas</h3><p style={muted}>Pilih satu dan lawan komputer.</p><div style={{display:"flex",justifyContent:"center",gap:9,flexWrap:"wrap",margin:"22px 0"}}>{["Batu","Gunting","Kertas"].map(v=><button key={v} style={buttonStyle} onClick={()=>playRps(v)}>{v}</button>)}</div><b>{rps?"Pilihanmu: "+rps:"Pilih gerakanmu"}</b><p style={muted}>{rpsResult}</p></div>}
   {mode==="tap"&&<div style={{textAlign:"center"}}><h3>Tap Challenge</h3><p style={muted}>Ketuk sebanyak mungkin selama 10 detik.</p><div style={{fontSize:32,fontWeight:800,margin:"15px 0"}}>{tapTime}s · {tapCount} tap</div><button type="button" disabled={!tapRunning} onClick={()=>setTapCount(c=>c+1)} style={{...buttonStyle,width:"min(100%,300px)",height:100,fontSize:22,background:tapRunning?"#7042b7":"#292238"}}>{tapRunning?"TAP!":tapTime===0?"WAKTU HABIS":"MULAI"}</button>{!tapRunning&&<p><button style={buttonStyle} onClick={startTap}>Mulai / Ulangi</button></p>}</div>}
  </div>
  <p style={{...muted,marginTop:12}}>Skor mini-game tambahan ini berjalan lokal di perangkat dan tidak memengaruhi transaksi maupun status Premium.</p>
 </section>;
}
