"use client";

import { useState } from "react";
import WelcomeFlow from "./components/WelcomeFlow";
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
          <a href="#games" onClick={closeMenu}>Gaming</a>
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
            <a className="primary-btn" href="#games">Jelajahi VORTEX <ArrowRight size={17} /></a>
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

      <section className="section gaming-section" id="games">
        <div className="section-kicker">01 / GAMING CENTER</div>
        <div className="section-heading">
          <div><h2>Ready, set, <span>play.</span></h2><p>Temukan tantangan baru, pecahkan skor terbaikmu, dan nikmati berbagai genre permainan.</p></div>
          <span className="count-pill"><Gamepad2 size={15} /> 100+ GAME TARGET</span>
        </div>
        <div className="category-row">{categories.map((cat) => <span className="category-chip" key={cat}>{cat}</span>)}</div>
        <div className="coming-panel">
          <div className="coming-icon"><Trophy size={27} /></div>
          <div><span className="coming-label">GAME LIBRARY</span><h3>Petualangan pertamamu segera dimulai.</h3><p>Gaming Center sedang disiapkan. Game akan ditambahkan bertahap dan setiap game harus benar-benar bisa dimainkan.</p></div>
          <span className="coming-status">COMING SOON</span>
        </div>
      </section>

      <section className="section other-section">
        <div className="section-kicker">02 — 04 / EXPLORE MORE</div>
        <div className="mini-grid">
          <article className="mini-card marketplace" id="marketplace"><div className="mini-icon"><ShoppingBag /></div><span>02 / DIGITAL STORE</span><h3>Trade your way.</h3><p>Marketplace untuk produk digital, voucher, APK, dan layanan pilihan.</p><a href="#account">Segera hadir <ChevronRight size={15} /></a></article>
          <article className="mini-card ai" id="ai"><div className="mini-icon"><Sparkles /></div><span>03 / AI CENTER</span><h3>Make ideas happen.</h3><p>Asisten AI untuk membantu kreativitas, menulis, dan eksplorasi ide.</p><a href="#account">Segera hadir <ChevronRight size={15} /></a></article>
          <article className="mini-card technology" id="technology"><div className="mini-icon"><Cpu /></div><span>04 / TECH LAB</span><h3>Tools that help.</h3><p>QR generator, password generator, kalkulator, dan tools digital lainnya.</p><a href="#account">Segera hadir <ChevronRight size={15} /></a></article>
        </div>
      </section>

      <section className="premium-band" id="account">
        <div className="premium-symbol"><Crown size={25} /></div>
        <div><span>VORTEX PREMIUM</span><h2>Unlock more. Explore further.</h2><p>Nikmati fitur tambahan tanpa mengorbankan keadilan dalam permainan.</p></div>
        <span className="premium-note">DETAIL PAKET MENYUSUL</span>
      </section>

      <footer className="footer">
        <a className="brand" href="#"><span className="brand-mark">V</span><span>VORTEX<small>BY RAMZZ</small></span></a>
        <p>Play. Trade. Create. Explore.</p>
        <span>© 2026 VORTEX By ramzz. All rights reserved.</span>
      </footer>
    </main>
  );
}