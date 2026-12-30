"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { Bell, Clock3 } from "lucide-react";

type Announcement = { id: string; title: string; body: string; created_at: string };

export default function MemberAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) { if (active) { setItems([]); setReady(true); } return; }
      try {
        const response = await fetch("/api/announcements", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const result = await response.json();
        if (active && response.ok) setItems(result.announcements || []);
      } catch { /* keep the page usable if announcements cannot load */ }
      if (active) setReady(true);
    }
    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  if (!ready || items.length === 0) return null;
  return (
    <section className="section member-announcements" id="notifications">
      <div className="section-kicker">VORTEX COMMUNITY / UPDATES</div>
      <div className="member-announcements-head"><div><span className="member-bell"><Bell size={19}/></span><div><h2>Pengumuman <span>VORTEX.</span></h2><p>Informasi terbaru langsung dari Owner.</p></div></div><span>{items.length} INFO</span></div>
      <div className="member-announcements-list">
        {items.map(item => <article key={item.id}><div className="member-announcement-meta"><strong>{item.title}</strong><small><Clock3 size={13}/>{new Date(item.created_at).toLocaleString("id-ID")}</small></div><p>{item.body}</p></article>)}
      </div>
    </section>
  );
}
