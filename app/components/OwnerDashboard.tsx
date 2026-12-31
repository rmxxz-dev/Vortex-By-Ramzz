"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { Activity, Bell, CheckCircle2, Clock3, Crown, ExternalLink, RefreshCw, Send, Shield, ShoppingBag, Trash2, Users, XCircle } from "lucide-react";

type DashboardData = {
  stats: { total: number; owners: number; admins: number; members: number; marketplaceOrders?: number; pendingPremium?: number };
  recentUsers: { id: string; username: string; email: string; role: string; created_at: string }[];
};
type Announcement = { id: string; title: string; body: string; created_at: string };
type PremiumOrder = { id: string; user_id: string; username: string; email: string; package_days: number; amount: number; payment_method: string; proofUrl: string | null; created_at: string };
type ActivityLog = { id:string; action:string; target_type:string|null; target_id:string|null; details:string|null; created_at:string };

export default function OwnerDashboard() {
  const [visible, setVisible] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [premiumOrders, setPremiumOrders] = useState<PremiumOrder[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [reviewing, setReviewing] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setCheckingRole(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !sessionData.session?.user?.id) { setVisible(false); setData(null); setCheckingRole(false); return; }
    setLoading(true); setError("");
    try {
      const { data: profile, error: roleError } = await supabase.from("profiles").select("role").eq("id", sessionData.session.user.id).maybeSingle();
      if (roleError) throw new Error("Gagal membaca role akun dari Supabase: " + roleError.message);
      if (profile?.role !== "owner") {
        setVisible(false); setData(null);
        setError("");
        return;
      }
      setVisible(true);
      const headers = { Authorization: `Bearer ${token}` };
      const dashboardResponse = await fetch("/api/owner/dashboard", { headers, cache: "no-store" });
      const result = await dashboardResponse.json();
      if (!dashboardResponse.ok) throw new Error(result.error || "Dashboard tidak dapat dimuat.");
      setData(result);
      const announcementResponse = await fetch("/api/announcements", { headers, cache: "no-store" });
      const announcementResult = await announcementResponse.json();
      if (announcementResponse.ok) setAnnouncements(announcementResult.announcements || []);
      else { setAnnouncements([]); setError(announcementResult.error || "Jalankan SQL pengumuman di Supabase untuk mengaktifkan notifikasi."); }
      const activityResponse = await fetch("/api/owner/activity", { headers, cache: "no-store" });
      const activityResult = await activityResponse.json();
      if (activityResponse.ok) setActivityLogs(activityResult.logs || []);
      else setActivityLogs([]);
      const premiumResponse = await fetch("/api/owner/premium-orders", { headers, cache: "no-store" });
      const premiumResult = await premiumResponse.json();
      if (premiumResponse.ok) setPremiumOrders(premiumResult.orders || []);
      else setError(premiumResult.error || "Daftar pembayaran Premium gagal dimuat.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally { setLoading(false); setCheckingRole(false); }
  }, []);

  useEffect(() => {
    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => listener.subscription.unsubscribe();
  }, [load]);

  async function reviewPremium(orderId: string, action: "approve" | "reject") {
    const prompt = action === "approve" ? "Setujui pembayaran ini dan aktifkan Premium member?" : "Tolak pembayaran ini?";
    if (!window.confirm(prompt)) return;
    setReviewing(orderId); setError(""); setNotice("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const response = await fetch("/api/owner/premium-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session?.access_token || ""}` },
        body: JSON.stringify({ orderId, action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Review pembayaran gagal.");
      setNotice(action === "approve" ? "Pembayaran disetujui. Premium member telah diaktifkan." : "Pembayaran ditolak.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
    finally { setReviewing(""); }
  }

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

  if (!visible) return null;

  return (
    <section className="section owner-dashboard" id="owner-dashboard">
      {visible && <button type="button" onClick={() => document.getElementById("owner-dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" })} aria-label="Buka Owner Dashboard" style={{ position: "fixed", right: 16, bottom: 88, zIndex: 1200, display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 16px", border: "1px solid rgba(185,140,255,.55)", borderRadius: 999, background: "linear-gradient(135deg,#7c3aed,#4c1d95)", color: "#fff", fontWeight: 800, boxShadow: "0 8px 28px rgba(76,29,149,.45)", cursor: "pointer" }}><Crown size={16} /> Owner Dashboard</button>}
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
          <article><Activity/><small>MEMBER</small><strong>{data.stats.members}</strong></article>\n          <article><ShoppingBag/><small>PESANAN STORE</small><strong>{data.stats.marketplaceOrders ?? 0}</strong></article>\n          <article><Clock3/><small>PREMIUM MENUNGGU</small><strong>{data.stats.pendingPremium ?? 0}</strong></article>
        </div>
        <div className="owner-table-wrap">
          <div className="owner-table-title"><div><h3>Pengguna terbaru</h3><p>Delapan akun terakhir yang terdaftar.</p></div><span>LIVE DATA</span></div>
          <div className="owner-table-scroll"><table className="owner-table">
            <thead><tr><th>USERNAME</th><th>EMAIL</th><th>ROLE</th><th>TERDAFTAR</th></tr></thead>
            <tbody>{data.recentUsers.map(user => <tr key={user.id}><td>@{user.username}</td><td>{user.email}</td><td><span className={"owner-role " + user.role}>{user.role}</span></td><td>{new Date(user.created_at).toLocaleDateString("id-ID")}</td></tr>)}</tbody>
          </table></div>
        </div>
        <div className="owner-activity-panel">
          <div className="owner-table-title"><div><h3><Activity size={18}/> Log Aktivitas Owner</h3><p>Catatan tindakan administratif terbaru di VORTEX.</p></div><span>{activityLogs.length} LOG</span></div>
          {activityLogs.length===0 ? <p className="owner-empty">Belum ada aktivitas tercatat.</p> : <div className="owner-activity-list">{activityLogs.map(log=><article key={log.id}><span className="owner-activity-dot"/><div><strong>{log.details || log.action}</strong><small>{log.action.replaceAll("_"," ")} · {new Date(log.created_at).toLocaleString("id-ID")}</small></div></article>)}</div>}
        </div>
        <div className="owner-premium-orders">
          <div className="owner-table-title"><div><h3><Crown size={18}/> Verifikasi Premium</h3><p>Periksa bukti transfer. Persetujuan akan menambahkan masa Premium secara otomatis.</p></div><span>{premiumOrders.length} MENUNGGU</span></div>
          {premiumOrders.length === 0 ? <p className="owner-empty">Belum ada pembayaran yang menunggu verifikasi.</p> : <div className="owner-premium-list">{premiumOrders.map(order => <article key={order.id}>
            <div className="owner-premium-order-head"><div><strong>@{order.username}</strong><small>{order.email}</small></div><b>Rp{order.amount.toLocaleString("id-ID")}</b></div>
            <p>{order.package_days} hari Premium · {order.payment_method.toUpperCase()} · {new Date(order.created_at).toLocaleString("id-ID")}</p>
            {order.proofUrl ? <a className="owner-proof-link" href={order.proofUrl} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Lihat bukti pembayaran</a> : <small className="owner-error">Bukti tidak dapat dibuka. Periksa bucket penyimpanan.</small>}
            <div className="owner-premium-actions"><button type="button" disabled={!!reviewing} onClick={() => void reviewPremium(order.id, "approve")}><CheckCircle2 size={15}/>{reviewing === order.id ? "Memproses..." : "Setujui & Aktifkan"}</button><button type="button" disabled={!!reviewing} onClick={() => void reviewPremium(order.id, "reject")}><XCircle size={15}/> Tolak</button></div>
          </article>)}</div>}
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
