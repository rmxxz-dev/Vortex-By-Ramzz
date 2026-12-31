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
  const [userId, setUserId] = useState("");

  useEffect(() => {
    let active = true;
    let currentUserId = "";

    async function load(user = currentUserId) {
      if (!user) {
        if (active) { setItems([]); setReadIds([]); setReady(true); }
        return;
      }
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token || data.session?.user.id !== user) return;
        const response = await fetch("/api/announcements", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const result = await response.json();
        if (active && response.ok && currentUserId === user) setItems(Array.isArray(result.announcements) ? result.announcements : []);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active && currentUserId === user) setReady(true);
      }
    }

    function applyUser(nextUserId: string) {
      currentUserId = nextUserId;
      setUserId(nextUserId);
      setReady(false);
      setShowUnread(false);
      if (!nextUserId) {
        setItems([]);
        setReadIds([]);
        setReady(true);
        return;
      }
      try {
        const saved = JSON.parse(window.localStorage.getItem("vortex-read-announcements-" + nextUserId) || "[]");
        setReadIds(Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : []);
      } catch { setReadIds([]); }
      void load(nextUserId);
    }

    supabase.auth.getSession().then(({ data }) => {
      if (active) applyUser(data.session?.user.id || "");
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => applyUser(session?.user.id || ""));
    const timer = window.setInterval(() => { if (currentUserId) void load(currentUserId); }, 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
      listener.subscription.unsubscribe();
    };
  }, []);

  const unreadCount = items.filter(item => !readIds.includes(item.id)).length;
  const visibleItems = items.filter(item => !showUnread || !readIds.includes(item.id));

  function saveReadIds(next: string[]) {
    setReadIds(next);
    if (userId) window.localStorage.setItem("vortex-read-announcements-" + userId, JSON.stringify(next));
  }

  function markRead(id: string) {
    if (!readIds.includes(id)) saveReadIds([...readIds, id]);
  }

  function markAllRead() {
    saveReadIds(Array.from(new Set([...readIds, ...items.map(item => item.id)])));
  }

  if (!ready || !userId || items.length === 0) return null;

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
