"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Brain, Clock3, Gamepad2, MousePointer2, Play, RotateCcw, Sparkles, Trophy, X } from "lucide-react";

type GameId = "reaction" | "click" | "guess" | "math";
type GameInfo = { id: GameId; title: string; category: string; description: string; icon: typeof Gamepad2; badge: string };

const games: GameInfo[] = [
  { id: "reaction", title: "Tes Kecepatan Reaksi", category: "Reflex", description: "Uji seberapa cepat kamu merespons perubahan warna.", icon: MousePointer2, badge: "REACTION TEST" },
  { id: "click", title: "Klik Secepatnya", category: "Arcade", description: "Kumpulkan klik sebanyak mungkin dalam 10 detik.", icon: Gamepad2, badge: "SPEED CLICK" },
  { id: "guess", title: "Tebak Angka", category: "Brain", description: "Temukan angka rahasia dari petunjuk yang diberikan.", icon: Sparkles, badge: "NUMBER PUZZLE" },
  { id: "math", title: "Math Sprint", category: "Puzzle", description: "Jawab soal matematika sederhana dengan cepat.", icon: Brain, badge: "BRAIN TRAINING" },
];

const categories = ["Semua", "Arcade", "Puzzle", "Brain", "Racing", "Casual", "Strategy", "Board Games", "Reflex", "Multiplayer"];

export default function GamingCenter() {
  const [category, setCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<GameId | null>(null);
  const [reactionPhase, setReactionPhase] = useState<"idle" | "wait" | "ready" | "done">("idle");
  const [reactionStart, setReactionStart] = useState(0);
  const [reactionScore, setReactionScore] = useState<number | null>(null);
  const [clickRunning, setClickRunning] = useState(false);
  const [clickTime, setClickTime] = useState(10);
  const [clickScore, setClickScore] = useState(0);
  const [guessTarget, setGuessTarget] = useState(0);
  const [guessInput, setGuessInput] = useState("");
  const [guessTries, setGuessTries] = useState(0);
  const [guessMessage, setGuessMessage] = useState("Aku sudah memilih angka 1–100. Bisa kamu temukan?");
  const [mathA, setMathA] = useState(7);
  const [mathB, setMathB] = useState(8);
  const [mathInput, setMathInput] = useState("");
  const [mathScore, setMathScore] = useState(0);
  const [mathCount, setMathCount] = useState(0);
  const [mathMessage, setMathMessage] = useState("Jawab 5 soal untuk menyelesaikan tantangan.");

  const filtered = games.filter((game) => (category === "Semua" || game.category === category) && (game.title + " " + game.description).toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    if (reactionPhase !== "wait") return;
    const timer = window.setTimeout(() => {
      setReactionStart(Date.now());
      setReactionPhase("ready");
    }, 1600 + Math.random() * 2400);
    return () => window.clearTimeout(timer);
  }, [reactionPhase]);

  useEffect(() => {
    if (!clickRunning) return;
    const timer = window.setInterval(() => setClickTime((time) => {
      if (time <= 1) {
        window.clearInterval(timer);
        setClickRunning(false);
        return 0;
      }
      return time - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [clickRunning]);

  function openGame(id: GameId) {
    setSelected(id);
    setReactionPhase("idle"); setReactionScore(null);
    setClickRunning(false); setClickTime(10); setClickScore(0);
    setGuessTarget(Math.floor(Math.random() * 100) + 1); setGuessInput(""); setGuessTries(0);
    setGuessMessage("Aku sudah memilih angka 1–100. Bisa kamu temukan?");
    setMathA(Math.floor(Math.random() * 12) + 2); setMathB(Math.floor(Math.random() * 12) + 2);
    setMathInput(""); setMathScore(0); setMathCount(0); setMathMessage("Jawab 5 soal untuk menyelesaikan tantangan.");
  }

  function checkGuess() {
    const value = Number(guessInput);
    if (!guessInput || value < 1 || value > 100) { setGuessMessage("Masukkan angka antara 1 sampai 100."); return; }
    setGuessTries((n) => n + 1);
    if (value === guessTarget) setGuessMessage("Tepat! Kamu berhasil menemukan angkanya. 🎉");
    else setGuessMessage(value < guessTarget ? "Terlalu kecil. Coba angka yang lebih besar!" : "Terlalu besar. Coba angka yang lebih kecil!");
  }

  function submitMath() {
    if (mathCount >= 5 || mathInput.trim() === "") return;
    const correct = Number(mathInput) === mathA + mathB;
    const nextCount = mathCount + 1;
    setMathScore((score) => score + (correct ? 1 : 0));
    setMathCount(nextCount);
    setMathMessage(correct ? "Benar! Lanjut soal berikutnya." : "Belum tepat, tetap semangat!");
    setMathInput("");
    if (nextCount < 5) { setMathA(Math.floor(Math.random() * 12) + 2); setMathB(Math.floor(Math.random() * 12) + 2); }
    else setMathMessage("Selesai! Skor kamu: " + (mathScore + (correct ? 1 : 0)) + " dari 5.");
  }

  return (
    <section className="section gaming-section" id="games">
      <div className="section-kicker">01 / GAMING CENTER</div>
      <div className="section-heading">
        <div><h2>Ready, set, <span>play.</span></h2><p>Mulai dari tantangan refleks sampai asah otak. Pilih game dan langsung mainkan.</p></div>
        <span className="count-pill"><Gamepad2 size={15} /> 4 GAME TERSEDIA · 100+ TARGET</span>
      </div>
      <div className="game-toolbar">
        <div className="game-categories">{categories.map((item) => <button type="button" className={category === item ? "category-chip active" : "category-chip"} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>
        <input className="game-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari game..." aria-label="Cari game" />
      </div>
      <div className="game-grid">
        {filtered.map((game) => { const Icon = game.icon; return (
          <article className="game-card" key={game.id}>
            <div className={"game-cover cover-" + game.id}><Icon size={34} /><span>{game.badge}</span></div>
            <div className="game-card-body"><div className="game-card-meta"><span>{game.category}</span><span>GRATIS</span></div><h3>{game.title}</h3><p>{game.description}</p><button type="button" className="game-play-btn" onClick={() => openGame(game.id)}>Main sekarang <Play size={14} fill="currentColor" /></button></div>
          </article>
        ); })}
      </div>
      {filtered.length === 0 && <div className="game-empty">Game tidak ditemukan di kategori ini.</div>}
      <div className="game-progress-note"><Trophy size={17} /><span>Ini batch pertama Gaming Center. Game tambahan akan hadir bertahap, dan skor lokal ini belum tersimpan ke akun.</span></div>

      {selected && <div className="game-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <div className="game-modal" role="dialog" aria-modal="true" aria-label="Area permainan">
          <div className="game-modal-head"><button type="button" className="game-back" onClick={() => setSelected(null)}><ArrowLeft size={16} /> Kembali</button><button type="button" className="game-close" aria-label="Tutup game" onClick={() => setSelected(null)}><X size={19} /></button></div>
          {selected === "reaction" && <div className="play-area"><span className="play-kicker">REFLEX CHALLENGE</span><h2>Tes Kecepatan Reaksi</h2><p>Tekan tombol saat berubah hijau. Jangan terburu-buru!</p><button type="button" className={"reaction-pad " + reactionPhase} onClick={() => { if (reactionPhase === "idle" || reactionPhase === "done") { setReactionScore(null); setReactionPhase("wait"); } else if (reactionPhase === "wait") { setReactionPhase("done"); setReactionScore(-1); } else { setReactionScore(Date.now() - reactionStart); setReactionPhase("done"); } }}>{reactionPhase === "idle" || reactionPhase === "done" ? "MULAI TES" : reactionPhase === "wait" ? "TUNGGU..." : "KLIK SEKARANG!"}</button>{reactionScore !== null && <strong className="play-result">{reactionScore < 0 ? "Terlalu cepat! Coba lagi." : "Waktu reaksi: " + reactionScore + " ms"}</strong>}</div>}
          {selected === "click" && <div className="play-area"><span className="play-kicker">SPEED CLICK</span><h2>Klik Secepatnya</h2><p>Tekan tombol sebanyak mungkin sebelum waktu habis.</p><div className="click-stats"><span><Clock3 size={16} /> {clickTime} detik</span><span><MousePointer2 size={16} /> {clickScore} klik</span></div><button type="button" className="click-pad" disabled={!clickRunning} onClick={() => setClickScore((score) => score + 1)}>{clickRunning ? "KLIK AKU!" : clickTime === 0 ? "WAKTU HABIS" : "SIAP?"}</button>{!clickRunning && <button type="button" className="play-again" onClick={() => { setClickTime(10); setClickScore(0); setClickRunning(true); }}>Mulai / ulangi <RotateCcw size={14} /></button>}</div>}
          {selected === "guess" && <div className="play-area"><span className="play-kicker">NUMBER PUZZLE</span><h2>Tebak Angka</h2><p>{guessMessage}</p><div className="guess-form"><input type="number" min="1" max="100" value={guessInput} onChange={(event) => setGuessInput(event.target.value)} placeholder="1–100" /><button type="button" onClick={checkGuess}>Tebak</button></div><strong className="play-result">Jumlah percobaan: {guessTries}</strong><button type="button" className="play-again" onClick={() => { setGuessTarget(Math.floor(Math.random() * 100) + 1); setGuessInput(""); setGuessTries(0); setGuessMessage("Angka baru sudah dipilih. Ayo coba lagi!"); }}>Angka baru <RotateCcw size={14} /></button></div>}
          {selected === "math" && <div className="play-area"><span className="play-kicker">BRAIN TRAINING</span><h2>Math Sprint</h2><p>{mathMessage}</p><div className="math-question">{mathCount >= 5 ? "SELESAI" : mathA + " + " + mathB + " = ?"}</div>{mathCount < 5 && <div className="guess-form"><input type="number" value={mathInput} onChange={(event) => setMathInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") submitMath(); }} placeholder="Jawaban" /><button type="button" onClick={submitMath}>Jawab</button></div>}<strong className="play-result">Soal: {mathCount}/5 · Benar: {mathScore}</strong><button type="button" className="play-again" onClick={() => { setMathA(Math.floor(Math.random() * 12) + 2); setMathB(Math.floor(Math.random() * 12) + 2); setMathInput(""); setMathScore(0); setMathCount(0); setMathMessage("Jawab 5 soal untuk menyelesaikan tantangan."); }}>Mulai ulang <RotateCcw size={14} /></button></div>}
        </div>
      </div>}
    </section>
  );
}
