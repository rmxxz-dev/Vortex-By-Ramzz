"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Bot, Code2, Copy, Lightbulb, MessageSquare, PenLine, Send,
  Sparkles, Trash2, WandSparkles, LoaderCircle, Plus
} from "lucide-react";

type Mode = "idea" | "writing" | "coding" | "prompt";
type ChatMessage = { role: "user" | "assistant"; content: string };
const modes: { id: Mode; name: string; desc: string; icon: any }[] = [
  { id: "idea", name: "Generator Ide", desc: "Cari inspirasi konten dan proyek", icon: Lightbulb },
  { id: "writing", name: "Asisten Menulis", desc: "Buat teks, caption, dan deskripsi", icon: PenLine },
  { id: "coding", name: "Coding Assistant", desc: "Bantu memahami dan menyusun kode", icon: Code2 },
  { id: "prompt", name: "Prompt Builder", desc: "Susun prompt yang lebih terarah", icon: WandSparkles }
];

export default function AICenter() {
  const [tab, setTab] = useState<"chat" | "studio">("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Halo! Aku VORTEX AI 👋\n\nAku siap membantu menjawab pertanyaan, mencari ide, menulis, belajar coding, dan banyak hal lainnya. Ada yang ingin kamu tanyakan?" }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("idea");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("Santai dan kreatif");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const clean = chatInput.trim();
    if (!clean || sending) return;
    const next: ChatMessage[] = [...messages, { role: "user", content: clean }];
    setMessages(next);
    setChatInput("");
    setChatError("");
    setSending(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-20) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "AI belum bisa menjawab. Coba lagi.");
      setMessages((old) => [...old, { role: "assistant", content: data.answer }]);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setSending(false);
    }
  }

  function newChat() {
    setMessages([{ role: "assistant", content: "Percakapan baru dimulai. Mau ngobrol tentang apa?" }]);
    setChatError("");
    setChatInput("");
  }

  function generate() {
    const clean = topic.trim();
    if (!clean) return;
    const templates: Record<Mode, string> = {
      idea: "Buat 5 ide kreatif tentang " + clean + ". Untuk setiap ide, berikan judul menarik, konsep singkat, target audiens, dan langkah awal. Gaya: " + tone + ".",
      writing: "Tulis sebuah teks tentang " + clean + ". Gunakan gaya " + tone + ", pembukaan yang menarik, isi yang jelas, dan penutup yang kuat. Jangan mengarang fakta yang tidak diberikan.",
      coding: "Bantu saya mengerjakan: " + clean + ". Jelaskan pendekatan, langkah implementasi, contoh kode yang relevan, dan hal yang perlu diuji. Gaya penjelasan: " + tone + ".",
      prompt: "Buat prompt AI yang terstruktur untuk kebutuhan: " + clean + ". Sertakan peran AI, konteks, tujuan, batasan, format output, dan kriteria hasil. Gaya: " + tone + "."
    };
    setResult(templates[mode]);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const active = modes.find((item) => item.id === mode)!;
  const Icon = active.icon;

  return (
    <section className="section ai-center-section" id="ai">
      <div className="section-kicker">03 / VORTEX AI CENTER</div>
      <div className="ai-center-head">
        <div><h2>Think smarter. <span>Create faster.</span></h2><p>Asisten digital untuk bertanya, belajar, dan mengembangkan ide.</p></div>
        <div className="ai-status"><span /> AI ASSISTANT</div>
      </div>

      <div className="ai-tabs" role="tablist" aria-label="AI workspace">
        <button type="button" className={tab === "chat" ? "active" : ""} onClick={() => setTab("chat")}><MessageSquare size={16} /> AI Chat</button>
        <button type="button" className={tab === "studio" ? "active" : ""} onClick={() => setTab("studio")}><WandSparkles size={16} /> Prompt Studio</button>
      </div>

      {tab === "chat" ? (
        <div className="vortex-chat">
          <div className="vortex-chat-head">
            <div className="ai-compose-title"><div className="ai-bot-icon"><Bot /></div><div><b>VORTEX AI</b><small>Asisten digital VORTEX</small></div></div>
            <button type="button" className="ai-new-chat" onClick={newChat}><Plus size={14} /> Chat baru</button>
          </div>
          <div className="vortex-chat-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={message.role === "user" ? "vortex-message user" : "vortex-message assistant"} key={index}>
                <div className="vortex-message-avatar">{message.role === "user" ? "K" : <Bot size={17} />}</div>
                <div className="vortex-message-body"><b>{message.role === "user" ? "Kamu" : "VORTEX AI"}</b><p>{message.content}</p></div>
              </div>
            ))}
            {sending && <div className="vortex-message assistant"><div className="vortex-message-avatar"><Bot size={17} /></div><div className="vortex-message-body"><b>VORTEX AI</b><p className="ai-thinking"><LoaderCircle size={15} /> Sedang berpikir...</p></div></div>}
            <div ref={chatEndRef} />
          </div>
          {chatError && <div className="ai-chat-error" role="alert">{chatError}</div>}
          <form className="vortex-chat-form" onSubmit={sendMessage}>
            <textarea value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Tanyakan apa saja kepada VORTEX AI..." rows={2} maxLength={4000} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} />
            <button type="submit" disabled={!chatInput.trim() || sending} aria-label="Kirim pesan">{sending ? <LoaderCircle size={18} className="ai-spin" /> : <Send size={18} />}</button>
          </form>
          <div className="vortex-chat-foot">Enter untuk mengirim · Shift + Enter untuk baris baru · Jawaban AI dapat keliru, periksa informasi penting.</div>
        </div>
      ) : (
        <div className="ai-workspace">
          <aside className="ai-mode-list"><div className="ai-mode-label">PILIH WORKSPACE</div>{modes.map((item) => { const MIcon = item.icon; return <button key={item.id} className={mode === item.id ? "ai-mode active" : "ai-mode"} onClick={() => { setMode(item.id); setResult(""); }}><MIcon size={18} /><span><b>{item.name}</b><small>{item.desc}</small></span></button>; })}</aside>
          <div className="ai-compose">
            <div className="ai-compose-title"><div className="ai-bot-icon"><Icon /></div><div><b>{active.name}</b><small>VORTEX creative workspace</small></div></div>
            <label className="ai-input-label" htmlFor="ai-topic">Apa yang ingin kamu buat?</label>
            <textarea id="ai-topic" value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Ceritakan ide atau kebutuhanmu secara singkat..." />
            <label className="ai-input-label" htmlFor="ai-tone">Gaya hasil</label>
            <select id="ai-tone" value={tone} onChange={(event) => setTone(event.target.value)}><option>Santai dan kreatif</option><option>Profesional dan rapi</option><option>Singkat dan langsung</option><option>Detail dan terstruktur</option></select>
            <button className="ai-generate" onClick={generate} disabled={!topic.trim()}><Sparkles size={17} /> Susun {active.name} <span>→</span></button>
            {result && <div className="ai-result"><div className="ai-result-top"><b><MessageSquare size={15} /> Hasil susunan</b><button onClick={copy}><Copy size={14} />{copied ? "Tersalin" : "Salin"}</button></div><p>{result}</p><small>Template prompt siap disalin dan digunakan.</small></div>}
          </div>
        </div>
      )}
      <div className="ai-disclaimer"><Sparkles size={17} /><span>VORTEX AI menggunakan layanan model AI melalui server. Koneksi aktif setelah pemilik website memasang API key di pengaturan Environment Variables Vercel. Jangan masukkan password atau informasi rahasia ke chat.</span></div>
    </section>
  );
}
