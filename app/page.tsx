"use client";

import { useState } from "react";
import WelcomeFlow from "./components/WelcomeFlow";
import GamingCenter from "./components/GamingCenter";
import Marketplace from "./components/Marketplace";
import AICenter from "./components/AICenter";
import {
  ArrowRight, Gamepad2, ShoppingBag, Sparkles, Cpu, Menu, X,
  Search, Crown, Zap, ShieldCheck, Trophy, ChevronRight
} from "lucide-react";

const pillars = [
  { icon: Gamepad2, name: "Gaming Center", desc: "Kumpulan mini games seru untuk mengisi waktu.", tag: "100+ GAMES", color: "violet", href: "#games" },
  { icon: ShoppingBag, name: "Marketplace", desc: "Temukan produk digital, voucher, APK, dan layanan.", tag: "DIGITAL STORE", color: "blue", href: "#marketplace" },
  { icon: Sparkles, name: "AI Center", desc: "Ruang kreativitas untuk ide, tulisan, dan coding.", tag: "SMART TOOLS", color: "pink", href: "#ai" },
  { icon: Cpu, name: "Technology", desc: "Tools praktis untuk kebutuhan digital sehari-hari.", tag: "UTILITIES", color: "cyan", href: "#technology" },
];

const categories = ["Arcade", "Puzzle", "Brain", "Racing", "Casual", "Strategy", "Board Games", "Reflex"];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showGames, setShowGames] = useState(false);
  const [search, setSearch] = useState("");

  const closeMenu = () => setMenuOpen(false);

  return (
    <main>
      <WelcomeFlow />
      <header className="topbar">
        <a className="brand" href="#" onClick={closeMenu}>
          <span className="brand-mark">V</span>
          <span>VORTEX<small>BY RAMZZ</small></span>
        </a>
        <nav className={menuOpen ? "nav-links nav-open" : "nav-links"}>
          <a href="#games" onClick={(e) => { e.preventDefault(); closeMenu(); setShowGames(true); }}>Gaming</a>
          <a href="#marketplace" onClick={closeMenu}>Marketplace</a>
          <a href="#ai" onClick={closeMenu}>AI Center</a>
          <a href="#technology" onClick={closeMenu}>Technology</a>
        </nav>
        <div className="top-actions">
          <a className="login-link" href="#account">Login</a>
          <a className="join-btn" href="#account">Mulai Sekarang <ArrowRight size={15} /></a>
        </div>
        <button className="menu-toggle" aria-label="Buka menu" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <section className="hero">
        <div className="hero-glow glow-one" />
        <div className="hero-glow glow-two" />
        <div className="hero-content">
          <div className="eyebrow"><span className="pulse-dot" /> YOUR DIGITAL PLAYGROUND</div>
          <h1>One place.<br /><span>Endless possibilities.</span></h1>
          <p className="hero-copy">Main game, temukan produk digital, eksplorasi AI, dan gunakan tools praktis. Semua dalam satu dunia bernama VORTEX.</p>
          <div className="hero-buttons">
            <button className="primary-btn" type="button" onClick={() => setShowGames(true)}>Jelajahi VORTEX <ArrowRight size={17} /></button>
            <a className="secondary-btn" href="#about">Kenali VORTEX</a>
          </div>
          <div className="hero-foot"><span><ShieldCheck size={15} /> Dibangun untuk komunitas</span><i /> <span><Zap size={15} /> Terus berkembang</span></div>
        </div>
        <div className="hero-art" aria-label="Ilustrasi visual VORTEX">
          <div className="orbit orbit-a" /><div className="orbit orbit-b" />
          <div className="core-card">
            <div className="core-top"><span className="core-dot" /><span>VORTEX SYSTEM</span><span className="live-label">● ONLINE SOON</span></div>
            <div className="core-v">V</div>
            <div className="core-name">VORTEX<span>BY RAMZZ</span></div>
            <div className="core-line" />
            <div className="core-bottom"><span>PLAY</span><span>TRADE</span><span>CREATE</span><span>EXPLORE</span></div>
          </div>
          <div className="float-chip chip-game"><Gamepad2 size={17} /> Gaming</div>
          <div className="float-chip chip-ai"><Sparkles size={17} /> AI Studio</div>
          <div className="float-chip chip-tech"><Cpu size={17} /> Tech Tools</div>
        </div>
        <div className="hero-bottom"><span>PLAY. TRADE. CREATE. EXPLORE.</span><span>SCROLL TO DISCOVER ↓</span></div>
      </section>

      <section className="section intro" id="about">
        <div className="section-kicker">WELCOME TO VORTEX</div>
        <div className="intro-row">
          <h2>Bukan sekadar website.<br /><span>Ini ruang eksplorasi digital.</span></h2>
          <p>Satu platform dengan banyak kemungkinan. Mulai dari hiburan ringan sampai alat bantu produktivitas, semuanya dirancang dalam satu pengalaman yang simpel dan modern.</p>
        </div>
        <div className="pillar-grid">
          {pillars.map(({ icon: Icon, name, desc, tag, color, href }, i) => (
            <a className="pillar-card" href={href} key={name}>
              <div className={"pillar-icon " + color}><Icon size={22} /></div>
              <div className="pillar-tag">{tag}</div>
              <h3>{name}</h3><p>{desc}</p>
              <span className="card-arrow"><ArrowRight size={17} /></span>
              <span className="card-index">0{i + 1}</span>
            </a>
          ))}
        </div>
      </section>

      <div className="explore-strip"><div><span className="section-kicker">MORE THAN JUST PLAY</span><h3>Satu tempat untuk <span>bermain, berkarya, dan berkembang.</span></h3><p>Mulai dari mini-game singkat, berburu produk digital, sampai memakai tools yang membantu aktivitasmu. VORTEX dirancang supaya semua hal penting terasa dekat dan mudah dijelajahi.</p></div><div className="explore-points"><div><Gamepad2/><b>Main santai</b><small>Tantangan ringan kapan saja.</small></div><div><Sparkles/><b>Eksplorasi ide</b><small>Ruang untuk kreativitas digital.</small></div><div><Cpu/><b>Tools praktis</b><small>Utilitas dalam satu tempat.</small></div></div></div>
      <div className={showGames ? "game-explore-panel is-open" : "game-explore-panel"} aria-hidden={!showGames}><div className="game-panel-top"><span>VORTEX / GAMING CENTER</span><button type="button" onClick={() => setShowGames(false)}><X size={17}/> Tutup</button></div><GamingCenter /></div>

      <Marketplace />

      <AICenter />

      <section className="section other-section">
        <div className="section-kicker">02 — 04 / EXPLORE MORE</div>
        <div className="mini-grid">
          <article className="mini-card marketplace"><div className="mini-icon"><ShoppingBag /></div><span>02 / DIGITAL STORE</span><h3>Trade your way.</h3><p>Marketplace untuk produk digital, voucher, APK, dan layanan pilihan.</p><a href="#account">Segera hadir <ChevronRight size={15} /></a></article>
          <article className="mini-card ai"><div className="mini-icon"><Sparkles /></div><span>03 / AI CENTER</span><h3>Make ideas happen.</h3><p>Asisten AI untuk membantu kreativitas, menulis, dan eksplorasi ide.</p><a href="#account">Segera hadir <ChevronRight size={15} /></a></article>
          <article className="mini-card technology" id="technology"><div className="mini-icon"><Cpu /></div><span>04 / TECH LAB</span><h3>Tools that help.</h3><p>QR generator, password generator, kalkulator, dan tools digital lainnya.</p><a href="#account">Segera hadir <ChevronRight size={15} /></a></article>
        </div>
      </section>

      <section className="premium-band" id="account">
        <div className="premium-symbol"><Crown size={25} /></div>
        <div><span>VORTEX PREMIUM</span><h2>Unlock more. Explore further.</h2><p>Nikmati fitur tambahan tanpa mengorbankan keadilan dalam permainan.</p></div>
        <span className="premium-note">DETAIL PAKET MENYUSUL</span>
      </section>

      <nav className="bottom-nav" aria-label="Navigasi utama"><a href="#" onClick={() => { setShowGames(false); window.scrollTo({top:0,behavior:"smooth"}); }} aria-label="Beranda"><Gamepad2 size={17}/><span>Beranda</span></a><button type="button" className="bottom-nav-play" onClick={() => setShowGames(true)}><Gamepad2 size={18}/><span>Gaming</span></button><a href="#marketplace" onClick={() => setShowGames(false)}><ShoppingBag size={17}/><span>Store</span></a><a href="#ai" onClick={() => setShowGames(false)}><Sparkles size={17}/><span>AI Center</span></a><a href="#technology" onClick={() => setShowGames(false)}><Cpu size={17}/><span>Tools</span></a></nav>
      <footer className="footer">
        <a className="brand" href="#"><span className="brand-mark">V</span><span>VORTEX<small>BY RAMZZ</small></span></a>
        <p>Play. Trade. Create. Explore.</p>
        <span>© 2026 VORTEX By ramzz. All rights reserved.</span>
      </footer>
    </main>
  );
}