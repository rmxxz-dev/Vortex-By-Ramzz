"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { Activity, Bell, Crown, RefreshCw, Send, Shield, Trash2, Users } from "lucide-react";

type DashboardData = {
  stats: { total: number; owners: number; admins: number; members: number };
  recentUsers: { id: string; username: string; email: string; role: string; created_at: string }[];
};
type Announcement = { id: string; title: string; body: string; created_at: string };

export default function OwnerDashboard() {
  const [visible, setVisible] = useState(false);
  const [data, setData] = useState<DashboardData | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) { setVisible(false); setData(null); return; }
    setLoading(true); setError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const dashboardResponse = await fetch("/api/owner/dashboard", { headers, cache: "no-store" });
      const result = await dashboardResponse.json();
      if (dashboardResponse.status === 403) { setVisible(false); setData(null); return; }
      if (!dashboardResponse.ok) throw new Error(result.error || "Dashboard tidak dapat dimuat.");
      setVisible(true); setData(result);
      const announcementResponse = await fetch("/api/announcements", { headers, cache: "no-store" });
      const announcementResult = await announcementResponse.json();
      if (announcementResponse.ok) setAnnouncements(announcementResult.announcements || []);
      else { setAnnouncements([]); setError(announcementResult.error || "Jalankan SQL pengumuman di Supabase untuk mengaktifkan notifikasi."); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => listener.subscription.unsubscribe();
  }, [load]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim(); const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) return;
    setSending(true); setError(""); setNotice("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const response = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token || ""}` },
        body: JSON.stringify({ title: cleanTitle, body: cleanBody }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pengumuman gagal dikirim.");
      setTitle(""); setBody(""); setNotice("Pengumuman berhasil diterbitkan untuk member VORTEX.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
    finally { setSending(false); }
  }

  async function removeAnnouncement(id: string) {
    if (!window.confirm("Hapus pengumuman ini dari VORTEX?")) return;
    setError(""); setNotice("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const response = await fetch("/api/announcements", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session?.access_token || ""}` },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pengumuman gagal dihapus.");
      setNotice("Pengumuman berhasil dihapus."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
  }

  if (!visible && !loading && !error) return null;

  return (
    <section className="section owner-dashboard" id="owner-dashboard">
      <div className="section-kicker">VORTEX CONTROL / OWNER ONLY</div>
      <div className="owner-head">
        <div><h2>Owner <span>Dashboard.</span></h2><p>Pusat ringkasan akun dan aktivitas komunitas VORTEX.</p></div>
        <button type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? "owner-spin" : ""}/> {loading ? "Memuat..." : "Perbarui"}</button>
      </div>
      {error && <p className="owner-error" role="alert">{error}</p>}
      {notice && <p className="owner-notice" role="status">{notice}</p>}
      {data && <>
        <div className="owner-stats">
          <article><Users/><small>TOTAL AKUN</small><strong>{data.stats.total}</strong></article>
          <article><Crown/><small>OWNER</small><strong>{data.stats.owners}</strong></article>
          <article><Shield/><small>ADMIN</small><strong>{data.stats.admins}</strong></article>
          <article><Activity/><small>MEMBER</small><strong>{data.stats.members}</strong></article>
        </div>
        <div className="owner-table-wrap">
          <div className="owner-table-title"><div><h3>Pengguna terbaru</h3><p>Delapan akun terakhir yang terdaftar.</p></div><span>LIVE DATA</span></div>
          <div className="owner-table-scroll"><table className="owner-table">
            <thead><tr><th>USERNAME</th><th>EMAIL</th><th>ROLE</th><th>TERDAFTAR</th></tr></thead>
            <tbody>{data.recentUsers.map(user => <tr key={user.id}><td>@{user.username}</td><td>{user.email}</td><td><span className={"owner-role " + user.role}>{user.role}</span></td><td>{new Date(user.created_at).toLocaleDateString("id-ID")}</td></tr>)}</tbody>
          </table></div>
        </div>
        <div className="owner-announcements">
          <div className="owner-table-title"><div><h3><Bell size={18}/> Pengumuman & Notifikasi</h3><p>Kirim informasi langsung ke seluruh member yang login.</p></div><span>{announcements.length} AKTIF</span></div>
          <form className="owner-announcement-form" onSubmit={publish}>
            <label>Judul pengumuman<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={90} placeholder="Contoh: Update Gaming Center" required /></label>
            <label>Isi pengumuman<textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={1200} rows={4} placeholder="Tulis informasi yang ingin disampaikan..." required /></label>
            <button type="submit" disabled={sending || !title.trim() || !body.trim()}><Send size={15}/>{sending ? "Menerbitkan..." : "Terbitkan Pengumuman"}</button>
          </form>
          <div className="owner-announcement-list">
            {announcements.length === 0 ? <p className="owner-empty">Belum ada pengumuman yang diterbitkan.</p> : announcements.map(item => (
              <article key={item.id}><div><strong>{item.title}</strong><small>{new Date(item.created_at).toLocaleString("id-ID")}</small></div><p>{item.body}</p><button type="button" aria-label="Hapus pengumuman" onClick={()=>void removeAnnouncement(item.id)}><Trash2 size={15}/> Hapus</button></article>
            ))}
          </div>
        </div>
      </>}
    </section>
  );
}
