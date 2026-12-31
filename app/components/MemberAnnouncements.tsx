"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { Bell, CheckCheck, Clock3 } from "lucide-react";

type Announcement = { id: string; title: string; body: string; created_at: string };

export default function MemberAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [ready, setReady] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [showUnread, setShowUnread] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      const saved = JSON.parse(window.localStorage.getItem("vortex-read-announcements") || "[]");
      if (Array.isArray(saved)) setReadIds(saved.filter((id): id is string => typeof id === "string"));
    } catch { /* Ignore malformed local preference data. */ }

    async function load() {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        if (active) { setItems([]); setReady(true); }
        return;
      }
      try {
        const response = await fetch("/api/announcements", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const result = await response.json();
        if (active && response.ok) setItems(result.announcements || []);
      } catch { /* Keep the page usable if notifications cannot load. */ }
      if (active) setReady(true);
    }

    void load();
    const timer = window.setInterval(() => { void load(); }, 60000);
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => {
      active = false;
      window.clearInterval(timer);
      listener.subscription.unsubscribe();
    };
  }, []);

  const unreadCount = items.filter(item => !readIds.includes(item.id)).length;
  const visibleItems = items.filter(item => !showUnread || !readIds.includes(item.id));

  function markRead(id: string) {
    setReadIds(current => {
      const next = current.includes(id) ? current : [...current, id];
      window.localStorage.setItem("vortex-read-announcements", JSON.stringify(next));
      return next;
    });
  }

  function markAllRead() {
    const next = Array.from(new Set([...readIds, ...items.map(item => item.id)]));
    setReadIds(next);
    window.localStorage.setItem("vortex-read-announcements", JSON.stringify(next));
  }

  if (!ready || items.length === 0) return null;

  return (
    <section className="section member-announcements" id="notifications">
      <div className="section-kicker">VORTEX COMMUNITY / UPDATES</div>
      <div className="member-announcements-head">
        <div><span className="member-bell"><Bell size={19}/></span><div><h2>Pengumuman <span>VORTEX.</span></h2><p>Informasi terbaru langsung dari Owner.</p></div></div>
        <span>{unreadCount} BELUM DIBACA</span>
      </div>
      <div className="member-announcement-actions">
        <button type="button" className={showUnread ? "active" : ""} onClick={() => setShowUnread(value => !value)}>
          {showUnread ? "Tampilkan semua" : "Belum dibaca"}
        </button>
        <button type="button" onClick={markAllRead}><CheckCheck size={14}/> Tandai semua dibaca</button>
      </div>
      <div className="member-announcements-list">
        {visibleItems.map(item => (
          <article key={item.id} className={readIds.includes(item.id) ? "is-read" : "is-unread"}>
            <div className="member-announcement-meta">
              <strong>{item.title}</strong>
              <small><Clock3 size={13}/>{new Date(item.created_at).toLocaleString("id-ID")}</small>
            </div>
            <p>{item.body}</p>
            {!readIds.includes(item.id) && <button type="button" className="member-mark-read" onClick={() => markRead(item.id)}>Tandai sudah dibaca</button>}
          </article>
        ))}
        {!visibleItems.length && <p className="member-empty">Semua pengumuman sudah dibaca.</p>}
      </div>
    </section>
  );
}
