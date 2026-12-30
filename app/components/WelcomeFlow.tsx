"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Fingerprint, Gamepad2, ShoppingBag, Sparkles, Cpu, ShieldCheck } from "lucide-react";

const slides = [
  { eyebrow: "WELCOME TO VORTEX", title: "Satu dunia, banyak kemungkinan.", body: "Selamat datang di VORTEX By ramzz. Tempat bermain, berkreasi, berbelanja digital, dan menjelajahi teknologi.", icon: Sparkles },
  { eyebrow: "PLAY", title: "Temukan keseruan baru.", body: "Jelajahi Gaming Center dengan berbagai genre mini games yang akan terus bertambah.", icon: Gamepad2 },
  { eyebrow: "TRADE & CREATE", title: "Semua kebutuhan digital dalam satu tempat.", body: "Temukan marketplace, AI Center, dan tools teknologi praktis dalam satu platform.", icon: ShoppingBag },
  { eyebrow: "YOUR SPACE", title: "Mulai perjalananmu.", body: "Buat akun VORTEX untuk menyimpan progres, favorit, riwayat, dan pengalamanmu.", icon: Cpu },
];

export default function WelcomeFlow() {
  const [mode, setMode] = useState<"loading" | "welcome" | "scan" | "returning" | "closed">("loading");
  const [slide, setSlide] = useState(0);
  const [scanDone, setScanDone] = useState(false);

  useEffect(() => {
    const visited = window.localStorage.getItem("vortex-intro-complete");
    if (visited) {
      setMode("returning");
      const timer = window.setTimeout(() => setMode("closed"), 1700);
      return () => window.clearTimeout(timer);
    }
    setMode("welcome");
  }, []);

  useEffect(() => {
    if (mode !== "scan") return;
    setScanDone(false);
    const timer = window.setTimeout(() => setScanDone(true), 2600);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const finish = () => {
    window.localStorage.setItem("vortex-intro-complete", "yes");
    setMode("closed");
  };

  if (mode === "loading" || mode === "closed") return null;

  if (mode === "returning") {
    return <div className="intro-screen returning-screen"><div className="intro-orb" /><div className="intro-brand-mark">V</div><span className="intro-eyebrow">VORTEX BY RAMZZ</span><h1>Selamat datang<br /><em>kembali.</em></h1><p>Senang melihatmu lagi. Menyiapkan ruang digitalmu...</p><div className="intro-loader"><i /></div></div>;
  }

  if (mode === "scan") {
    return <div className="intro-screen"><div className="intro-orb" /><div className="intro-brand-mark">V</div><span className="intro-eyebrow">IDENTITY EXPERIENCE</span><h1>Kenali pengalaman<br /><em>VORTEX-mu.</em></h1><div className={scanDone ? "fingerprint-wrap scan-done" : "fingerprint-wrap scanning"}><Fingerprint size={94} strokeWidth={1.25} /><span className="scan-line" /></div><h2>{scanDone ? "Animasi pemindaian selesai" : "Memindai sidik jari..."}</h2><p>Ini hanya animasi visual. VORTEX tidak membaca atau menyimpan data biometrik.</p>{scanDone && <button className="intro-primary" onClick={finish}>Lanjut ke VORTEX <ArrowRight size={17} /></button>}<button className="intro-skip" onClick={finish}>Lewati animasi</button></div>;
  }

  const current = slides[slide];
  const Icon = current.icon;
  return <div className="intro-screen"><div className="intro-orb" /><div className="intro-brand-mark">V</div><span className="intro-eyebrow">{current.eyebrow}</span><div className="welcome-icon"><Icon size={35} strokeWidth={1.5} /></div><h1>{current.title}</h1><p>{current.body}</p><div className="welcome-dots">{slides.map((item, index) => <button key={item.eyebrow} aria-label={`Slide ${index + 1}`} className={index === slide ? "active" : ""} onClick={() => setSlide(index)} />)}</div><div className="welcome-actions">{slide > 0 && <button className="intro-skip" onClick={() => setSlide(slide - 1)}>Kembali</button>}<button className="intro-primary" onClick={() => slide < slides.length - 1 ? setSlide(slide + 1) : setMode("scan")}>{slide < slides.length - 1 ? "Berikutnya" : "Mulai sekarang"} <ArrowRight size={17} /></button></div><button className="intro-skip" onClick={() => setMode("scan")}>Lewati perkenalan</button><div className="intro-safe"><ShieldCheck size={14} /> Pengalaman digital yang dirancang untukmu</div></div>;
}
