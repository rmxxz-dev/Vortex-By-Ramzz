"use client";
import {useState} from "react";
import {Bot,Code2,Copy,Lightbulb,MessageSquare,PenLine,Sparkles,WandSparkles} from "lucide-react";
type Mode="idea"|"writing"|"coding"|"prompt";
const modes:{id:Mode;name:string;desc:string;icon:any}[]=[
{id:"idea",name:"Generator Ide",desc:"Cari inspirasi konten dan proyek",icon:Lightbulb},
{id:"writing",name:"Asisten Menulis",desc:"Buat teks, caption, dan deskripsi",icon:PenLine},
{id:"coding",name:"Coding Assistant",desc:"Bantu memahami dan menyusun kode",icon:Code2},
{id:"prompt",name:"Prompt Builder",desc:"Susun prompt yang lebih terarah",icon:WandSparkles}
];
export default function AICenter(){
 const [mode,setMode]=useState<Mode>("idea"),[topic,setTopic]=useState(""),[tone,setTone]=useState("Santai dan kreatif"),[result,setResult]=useState(""),[copied,setCopied]=useState(false);
 function generate(){const clean=topic.trim();if(!clean)return;const templates:Record<Mode,string>={
 idea:"Buat 5 ide kreatif tentang "+clean+". Untuk setiap ide, berikan judul menarik, konsep singkat, target audiens, dan langkah awal. Gaya: "+tone+".",
 writing:"Tulis sebuah teks tentang "+clean+". Gunakan gaya "+tone+", pembukaan yang menarik, isi yang jelas, dan penutup yang kuat. Jangan mengarang fakta yang tidak diberikan.",
 coding:"Bantu saya mengerjakan: "+clean+". Jelaskan pendekatan, langkah implementasi, contoh kode yang relevan, dan hal yang perlu diuji. Gaya penjelasan: "+tone+".",
 prompt:"Buat prompt AI yang terstruktur untuk kebutuhan: "+clean+". Sertakan peran AI, konteks, tujuan, batasan, format output, dan kriteria hasil. Gaya: "+tone+"."
 };setResult(templates[mode]);}
 async function copy(){try{await navigator.clipboard.writeText(result);setCopied(true);setTimeout(()=>setCopied(false),1600)}catch{setCopied(false)}}
 const active=modes.find(m=>m.id===mode)!;const Icon=active.icon;
 return <section className="section ai-center-section" id="ai">
  <div className="section-kicker">03 / VORTEX AI CENTER</div>
  <div className="ai-center-head"><div><h2>Think smarter. <span>Create faster.</span></h2><p>Ruang bantu kreativitas, produktivitas, dan eksplorasi ide dalam satu tempat.</p></div><div className="ai-status"><span/> AI WORKSPACE</div></div>
  <div className="ai-workspace">
   <aside className="ai-mode-list"><div className="ai-mode-label">PILIH WORKSPACE</div>{modes.map(m=>{const MIcon=m.icon;return <button key={m.id} className={mode===m.id?"ai-mode active":"ai-mode"} onClick={()=>{setMode(m.id);setResult("")}}><MIcon size={18}/><span><b>{m.name}</b><small>{m.desc}</small></span></button>})}</aside>
   <div className="ai-compose"><div className="ai-compose-title"><div className="ai-bot-icon"><Bot/></div><div><b>{active.name}</b><small>VORTEX creative workspace</small></div></div><label className="ai-input-label">Apa yang ingin kamu buat?</label><textarea value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Ceritakan ide atau kebutuhanmu secara singkat..."/><label className="ai-input-label">Gaya hasil</label><select value={tone} onChange={e=>setTone(e.target.value)}><option>Santai dan kreatif</option><option>Profesional dan rapi</option><option>Singkat dan langsung</option><option>Detail dan terstruktur</option></select><button className="ai-generate" onClick={generate} disabled={!topic.trim()}><Sparkles size={17}/> Susun {active.name} <span>→</span></button>
    {result&&<div className="ai-result"><div className="ai-result-top"><b><MessageSquare size={15}/> Hasil susunan</b><button onClick={copy}><Copy size={14}/>{copied?"Tersalin":"Salin"}</button></div><p>{result}</p><small>Ini adalah template prompt yang disusun di perangkatmu, bukan jawaban dari model AI.</small></div>}
   </div>
  </div>
  <div className="ai-disclaimer"><Sparkles size={17}/><span>Workspace awal VORTEX. Generator prompt berjalan langsung di browser; chat AI generatif dan coding assistant berbasis model akan aktif setelah API aman dihubungkan.</span></div>
 </section>;
}
