"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Blocks, Brain, Check, CircleDot, Gamepad2, Layers3, Palette, Play, RotateCcw, Sparkles, Trophy, X } from "lucide-react";

type GameId = "merge" | "sort" | "stack" | "line" | "pixel";
const games = [
  {id:"merge" as const,title:"Neon Merge",category:"Puzzle",desc:"Gabungkan tile dengan angka sama untuk mencapai skor tertinggi.",tag:"MERGE PUZZLE",icon:Sparkles,cls:"merge"},
  {id:"sort" as const,title:"Color Sort",category:"Casual",desc:"Pindahkan warna sampai setiap tabung berisi satu warna saja.",tag:"SATISFYING SORT",icon:Palette,cls:"sort"},
  {id:"stack" as const,title:"Tower Rush",category:"Arcade",desc:"Jatuhkan balok tepat di atas menara dan bangun setinggi mungkin.",tag:"STACK CHALLENGE",icon:Layers3,cls:"stack"},
  {id:"line" as const,title:"One Line",category:"Brain",desc:"Hubungkan semua titik dalam satu jalur tanpa mengulang garis.",tag:"ONE-LINE PUZZLE",icon:CircleDot,cls:"line"},
  {id:"pixel" as const,title:"Glow Grid",category:"Puzzle",desc:"Nyalakan sel neon untuk membentuk pola rahasia.",tag:"PIXEL PATTERN",icon:Blocks,cls:"pixel"},
];
const categories=["Semua",...Array.from(new Set(games.map(game=>game.category)))];
const colors=["#a879ff","#49c8e8","#ff8cc8","#f4c45e"];

function newTiles(){return [0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,2];}
function moveTiles(board:number[],dir:string){
 const result=[...board]; const original=[...board]; let gained=0;
 const lines:number[][]=[];
 for(let r=0;r<4;r++) lines.push([0,1,2,3].map(c=>r*4+c));
 for(let c=0;c<4;c++) lines.push([0,1,2,3].map(r=>r*4+c));
 const chosen=dir==="left"||dir==="right"?lines.slice(0,4):lines.slice(4);
 for(const indexes of chosen){
  let ids=[...indexes]; if(dir==="right"||dir==="down")ids.reverse();
  let vals=ids.map(i=>result[i]).filter(Boolean); const merged:number[]=[];
  for(let i=0;i<vals.length;i++){if(vals[i]===vals[i+1]){merged.push(vals[i]*2);gained+=vals[i]*2;i++;}else merged.push(vals[i]);}
  ids.forEach((id,i)=>result[id]=merged[i]||0);
 }
 if(result.every((value,index)=>value===original[index]))return {board:result,gained:0};
 const empty=result.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
 if(empty.length){const at=empty[Math.floor(Math.random()*empty.length)];result[at]=Math.random()<.85?2:4;}
 return {board:result,gained};
}
export default function GamingCenter(){
 const [category,setCategory]=useState("Semua"),[query,setQuery]=useState(""),[selected,setSelected]=useState<GameId|null>(null);
 const [tiles,setTiles]=useState(newTiles()),[mergeScore,setMergeScore]=useState(0),[bestMerge,setBestMerge]=useState(0),[bestTower,setBestTower]=useState(0),[scoresReady,setScoresReady]=useState(false);
 const [tubes,setTubes]=useState([[0,1,2,0],[1,2,0,1],[2,0,1,2],[]]),[moves,setMoves]=useState(0),[from,setFrom]=useState<number|null>(null);
 const [tower,setTower]=useState(0),[stackPos,setStackPos]=useState(-8),[stackDir,setStackDir]=useState(1),[stackWidth,setStackWidth]=useState(5),[stackStarted,setStackStarted]=useState(false),[stackGameOver,setStackGameOver]=useState(false);
 const [linePath,setLinePath]=useState<number[]>([]),[lineDone,setLineDone]=useState(false),[lineMessage,setLineMessage]=useState("");
  const [pixelCells,setPixelCells]=useState<boolean[]>(Array(9).fill(false)),[pixelDone,setPixelDone]=useState(false);
 useEffect(()=>{try{setBestMerge(Number(localStorage.getItem("vortex-best-merge")||0));setBestTower(Number(localStorage.getItem("vortex-best-tower")||0));}catch{}setScoresReady(true);},[]);
 useEffect(()=>{if(!scoresReady)return;if(mergeScore>bestMerge){setBestMerge(mergeScore);localStorage.setItem("vortex-best-merge",String(mergeScore));}},[mergeScore,bestMerge,scoresReady]);
 useEffect(()=>{if(!scoresReady)return;if(tower>bestTower){setBestTower(tower);localStorage.setItem("vortex-best-tower",String(tower));}},[tower,bestTower,scoresReady]);
 useEffect(()=>{
  if(!stackStarted||selected!=="stack")return;
  const timer=window.setInterval(()=>{
   setStackPos(position=>{
    const next=position+stackDir*0.75;
    if(next>=8){setStackDir(-1);return 8;}
    if(next<=-8){setStackDir(1);return -8;}
    return next;
   });
  },24);
  return ()=>window.clearInterval(timer);
 },[stackStarted,selected,stackDir]);
 useEffect(()=>{
  if(selected!=="merge")return;
  function handleKey(event:KeyboardEvent){
   const directions:Record<string,string>={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"};
   const direction=directions[event.key];
   if(!direction)return;
   event.preventDefault();
   const next=moveTiles(tiles,direction);
   setTiles(next.board);
   if(next.gained)setMergeScore(score=>score+next.gained);
  }
  window.addEventListener("keydown",handleKey);
  return ()=>window.removeEventListener("keydown",handleKey);
 },[selected,tiles]);
 const filtered=games.filter(g=>(category==="Semua"||g.category===category)&&(g.title+" "+g.desc).toLowerCase().includes(query.toLowerCase()));
 function open(id:GameId){setSelected(id);setTiles(newTiles());setMergeScore(0);setTubes([[0,1,2,0],[1,2,0,1],[2,0,1,2],[]]);setMoves(0);setFrom(null);setTower(0);setStackPos(-8);setStackDir(1);setStackWidth(5);setStackStarted(false);setStackGameOver(false);setLinePath([]);setLineDone(false);setLineMessage("");setPixelCells(Array(9).fill(false));setPixelDone(false);}
 function merge(dir:string){const next=moveTiles(tiles,dir);setTiles(next.board);setMergeScore(s=>s+next.gained);}
 function sortTube(index:number){if(from===null){if(tubes[index].length)setFrom(index);return;}if(from===index){setFrom(null);return;}const src=[...tubes[from]],dst=[...tubes[index]];const ball=src[src.length-1];if(dst.length<4&&(!dst.length||dst[dst.length-1]===ball)){src.pop();dst.push(ball);const next=tubes.map((t,i)=>i===from?src:i===index?dst:t);setTubes(next);setMoves(m=>m+1);}setFrom(null);}
 function stackDrop(){if(stackGameOver)return;if(!stackStarted){setStackStarted(true);setTower(1);return;}const overlap=stackWidth*12-Math.abs(stackPos*5);if(overlap<12){setStackGameOver(true);setStackStarted(false);return;}setStackWidth(Math.max(1,Math.floor(overlap/12)));setTower(t=>t+1);setStackPos(stackDir>0?-8:8);}
 function resetStack(){setTower(0);setStackPos(-8);setStackDir(1);setStackWidth(5);setStackStarted(false);setStackGameOver(false);}
 const tubeSolved=tubes.slice(0,3).every(t=>t.length===4&&t.every(v=>v===t[0]));
 const points=[{x:50,y:12},{x:18,y:42},{x:82,y:42},{x:30,y:82},{x:70,y:82}];
 const edges=[[0,1],[0,2],[1,2],[1,3],[2,4],[3,4]];
 function togglePixel(i:number){if(pixelDone)return;const next=pixelCells.map((value,index)=>index===i?!value:value);setPixelCells(next);if(next.every((value,index)=>value===[0,2,4,6,8].includes(index)))setPixelDone(true);}
 function togglePoint(i:number){if(linePath.includes(i)||lineDone)return;if(linePath.length>0&&!edges.some(([a,b])=>(a===linePath[linePath.length-1]&&b===i)||(b===linePath[linePath.length-1]&&a===i))){setLineMessage("Titik ini tidak terhubung langsung. Pilih titik yang tersambung dengan titik terakhir.");return;}const next=[...linePath,i];setLinePath(next);setLineMessage("");if(next.length===5)setLineDone(true);}
 return <section className="section gaming-section" id="games">
  <div className="section-kicker">01 / GAMING CENTER</div>
  <div className="section-heading"><div><h2>Ready, set, <span>play.</span></h2><p>Mini-game modern yang ringan, interaktif, dan nyaman dimainkan di HP. Pilih tantanganmu!</p></div><span className="count-pill"><Gamepad2 size={15}/> 5 MINI GAMES · BATCH 01</span></div>
  <div className="game-toolbar"><div className="game-categories">{categories.map(c=><button type="button" key={c} className={category===c?"category-chip active":"category-chip"} onClick={()=>setCategory(c)}>{c}</button>)}</div><input className="game-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari mini game..." aria-label="Cari mini game"/></div>
  <div className="game-grid">{filtered.map(g=>{const Icon=g.icon;return <article className="game-card" key={g.id}><div className={"game-cover cover-"+g.cls}><Icon size={36}/><span>{g.tag}</span></div><div className="game-card-body"><div className="game-card-meta"><span>{g.category}</span><span>GRATIS</span></div><h3>{g.title}</h3><p>{g.desc}</p><button type="button" className="game-play-btn" onClick={()=>open(g.id)}>Main sekarang <Play size={14} fill="currentColor"/></button></div></article>})}</div>
  {!filtered.length&&<div className="game-empty">Belum ada game pada kategori atau pencarian ini. Game baru akan ditambahkan bertahap.</div>}
  <div className="game-progress-note"><Trophy size={17}/><span>Rekor Neon Merge dan Tower Rush tersimpan di perangkat ini. Progres lokal tidak otomatis tersinkron antarperangkat.</span></div>
  {selected&&<div className="game-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}><div className="game-modal" role="dialog" aria-modal="true">
   <div className="game-modal-head"><button type="button" className="game-back" onClick={()=>setSelected(null)}><ArrowLeft size={16}/> Kembali</button><button type="button" className="game-close" onClick={()=>setSelected(null)} aria-label="Tutup"><X size={19}/></button></div>
   {selected==="merge"&&<div className="play-area"><span className="play-kicker">NEON MERGE</span><h2>Gabungkan tile!</h2><p>Gunakan tombol panah keyboard atau tombol arah di layar. Tile dengan angka sama akan menyatu.</p><strong className="play-result">SKOR {mergeScore} · REKOR {bestMerge}</strong><div className="merge-board">{tiles.map((v,i)=><div key={i} className={v?"merge-tile tile-"+Math.min(v,128):"merge-tile"}>{v||""}</div>)}</div><div className="merge-controls"><button onClick={()=>merge("left")}>←</button><button onClick={()=>merge("up")}>↑</button><button onClick={()=>merge("down")}>↓</button><button onClick={()=>merge("right")}>→</button></div><button className="play-again" onClick={()=>{setTiles(newTiles());setMergeScore(0);}}><RotateCcw size={14}/> Mulai ulang</button></div>}
   {selected==="sort"&&<div className="play-area"><span className="play-kicker">COLOR SORT</span><h2>Sortir warnanya</h2><p>Pindahkan satu bola ke tabung kosong atau warna yang sama sampai tiap tabung seragam.</p><div className="sort-tubes">{tubes.map((tube,i)=><button key={i} className={from===i?"sort-tube selected":"sort-tube"} onClick={()=>sortTube(i)}>{tube.map((ball,j)=><i key={j} style={{background:colors[ball]}}/>)}</button>)}</div><strong className="play-result">{tubeSolved?"Berhasil! Semua warna sudah tersortir.": "Langkah: "+moves}</strong><button className="play-again" onClick={()=>{setTubes([[0,1,2,0],[1,2,0,1],[2,0,1,2],[]]);setMoves(0);setFrom(null);}}><RotateCcw size={14}/> Acak ulang</button></div>}
   {selected==="stack"&&<div className="play-area"><span className="play-kicker">TOWER RUSH</span><h2>Bangun menaramu</h2><p>Balok bergerak otomatis bolak-balik. Ketuk JATUHKAN saat posisinya pas; semakin meleset, semakin kecil menaramu.</p><strong className="play-result">{stackGameOver?"MENARA RUNTUH · ": "TINGGI: "}{tower} · REKOR: {bestTower}</strong><div className="tower-stage"><div className="tower-base"/>{Array.from({length:Math.min(tower,9)}).map((_,i)=><i key={i} className="tower-block" style={{bottom:12+i*17,left:"50%",width:Math.max(18,stackWidth*12)+"px",transform:"translateX(calc(-50% + "+(i%2?stackPos*2:0)+"px))"}}/>)}{stackStarted&&<i className="tower-moving" style={{left:"calc(50% + "+stackPos*5+"px)",width:stackWidth*12+"px"}}/>}</div><button className="tower-drop" disabled={stackGameOver} onClick={stackDrop}>{stackGameOver?"GAME OVER":stackStarted?"JATUHKAN BALOK":"MULAI"}</button><button className="play-again" onClick={resetStack}><RotateCcw size={14}/> Reset menara</button></div>}
   {selected==="pixel"&&<div className="play-area"><span className="play-kicker">GLOW GRID</span><h2>Temukan pola neon</h2><p>Nyalakan sel yang tepat untuk membentuk huruf X. Kamu bisa mematikan sel yang salah.</p><div className="pixel-grid">{pixelCells.map((active,i)=><button type="button" key={i} className={active?"pixel-cell active":"pixel-cell"} onClick={()=>togglePixel(i)} aria-label={"Sel "+(i+1)} disabled={pixelDone}/>)}</div><strong className="play-result">{pixelDone?"Pola berhasil disusun! ✨":pixelCells.filter(Boolean).length+" / 5 sel aktif"}</strong><button className="play-again" onClick={()=>{setPixelCells(Array(9).fill(false));setPixelDone(false);}}><RotateCcw size={14}/> Ulangi pola</button></div>}
   {selected==="line"&&<div className="play-area"><span className="play-kicker">ONE LINE</span><h2>Satu garis, semua titik</h2><p>Ketuk setiap titik satu kali. Rencanakan jalurmu sebelum mulai.</p><div className="line-board"><svg viewBox="0 0 100 100">{edges.map(([a,b],i)=><line key={i} x1={points[a].x} y1={points[a].y} x2={points[b].x} y2={points[b].y} stroke={linePath.includes(a)&&linePath.includes(b)?"#b18aff":"#54476e"} strokeWidth="1.8" strokeLinecap="round"/>)}{linePath.slice(1).map((p,i)=><line key={"p"+i} x1={points[linePath[i]].x} y1={points[linePath[i]].y} x2={points[p].x} y2={points[p].y} stroke="#d6baff" strokeWidth="3" strokeLinecap="round"/>)}{points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="5" fill={linePath.includes(i)?"#c6a4ff":"#211a34"} stroke="#c6a4ff" strokeWidth="1.5"/>)}</svg>{points.map((p,i)=><button key={i} className={linePath.includes(i)?"line-point visited":"line-point"} style={{left:p.x+"%",top:p.y+"%"}} onClick={()=>togglePoint(i)} aria-label={"Titik "+(i+1)}>{i+1}</button>)}</div><strong className="play-result">{lineDone?"Jalur selesai! Nice!": lineMessage || "Titik dikunjungi: "+linePath.length+"/5"}</strong><button className="play-again" onClick={()=>{setLinePath([]);setLineDone(false);setLineMessage("");}}><RotateCcw size={14}/> Ulangi puzzle</button></div>}
  </div></div>}
 </section>;
}
