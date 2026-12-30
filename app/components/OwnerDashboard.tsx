"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { Activity, Crown, RefreshCw, Shield, Users } from "lucide-react";

type DashboardData = {
  stats: { total: number; owners: number; admins: number; members: number };
  recentUsers: { id: string; username: string; email: string; role: string; created_at: string }[];
};

export default function OwnerDashboard() {
  const [visible, setVisible] = useState(false);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) { setVisible(false); setData(null); return; }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/owner/dashboard", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const result = await response.json();
      if (response.status === 403) { setVisible(false); setData(null); return; }
      if (!response.ok) throw new Error(result.error || "Dashboard tidak dapat dimuat.");
      setVisible(true);
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => listener.subscription.unsubscribe();
  }, [load]);

  if (!visible && !loading && !error) return null;

  return (
    <section className="section owner-dashboard" id="owner-dashboard">
      <div className="section-kicker">VORTEX CONTROL / OWNER ONLY</div>
      <div className="owner-head">
        <div><h2>Owner <span>Dashboard.</span></h2><p>Pusat ringkasan akun dan aktivitas komunitas VORTEX.</p></div>
        <button type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? "owner-spin" : ""}/> {loading ? "Memuat..." : "Perbarui"}</button>
      </div>
      {error && <p className="owner-error">{error}</p>}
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
      </>}
    </section>
  );
}
