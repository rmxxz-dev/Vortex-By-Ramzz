"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { AlertTriangle, Power, RefreshCw, Save, Search, ShieldCheck, Users } from "lucide-react";

type Control = { is_active: boolean; reason: string; message: string; updated_at?: string };
type ManagedUser = { id: string; username: string; email: string; role: string; created_at: string };

export default function OwnerControlPanel() {
  const [authorized, setAuthorized] = useState(false);
  const [control, setControl] = useState<Control>({ is_active: true, reason: "Maintenance", message: "" });
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [savingUser, setSavingUser] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const token = useCallback(async () => (await supabase.auth.getSession()).data.session?.access_token || "", []);

  const load = useCallback(async () => {
    const accessToken = await token();
    if (!accessToken) { setAuthorized(false); return; }
    setBusy(true); setError("");
    try {
      const headers = { Authorization: "Bearer " + accessToken };
      const [controlResponse, usersResponse] = await Promise.all([
        fetch("/api/owner/control", { headers, cache: "no-store" }),
        fetch("/api/owner/users", { headers, cache: "no-store" }),
      ]);
      const controlResult = await controlResponse.json();
      const usersResult = await usersResponse.json();
      if (controlResponse.status === 403 || usersResponse.status === 403) { setAuthorized(false); return; }
      if (!controlResponse.ok) throw new Error(controlResult.error || "Kontrol website gagal dimuat.");
      if (!usersResponse.ok) throw new Error(usersResult.error || "Daftar pengguna gagal dimuat.");
      setAuthorized(true); setControl(controlResult.control); setUsers(usersResult.users || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
    finally { setBusy(false); }
  }, [token]);

  useEffect(() => {
    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void load(); });
    return () => listener.subscription.unsubscribe();
  }, [load]);

  async function saveControl() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/owner/control", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + await token() },
        body: JSON.stringify(control),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pengaturan gagal disimpan.");
      setControl(result.control); setNotice("Pengaturan kontrol website berhasil disimpan.");
    } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
    finally { setBusy(false); }
  }

  async function searchUsers() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/owner/users?q=" + encodeURIComponent(query), { headers: { Authorization: "Bearer " + await token() }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pencarian pengguna gagal.");
      setUsers(result.users || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
    finally { setBusy(false); }
  }

  async function changeRole(user: ManagedUser, role: string) {
    if (user.role === role) return;
    if (!window.confirm("Ubah role @" + user.username + " menjadi " + role.toUpperCase() + "?")) return;
    setSavingUser(user.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/owner/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + await token() },
        body: JSON.stringify({ userId: user.id, role }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Role gagal diperbarui.");
      setUsers(current => current.map(item => item.id === user.id ? { ...item, role } : item));
      setNotice("Role @" + user.username + " berhasil diubah menjadi " + role.toUpperCase() + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
    finally { setSavingUser(""); }
  }

  if (!authorized && !error) return null;
  return <div className="owner-advanced">
    <div className="owner-table-title"><div><h3><ShieldCheck size={18}/> Kontrol & Manajemen VORTEX</h3><p>Pengaturan operasional dan hak akses pengguna.</p></div><button type="button" onClick={() => void load()} disabled={busy}><RefreshCw size={14}/> Perbarui</button></div>
    {error && <p className="owner-error" role="alert">{error}</p>}
    {notice && <p className="owner-notice" role="status">{notice}</p>}
    <section className="owner-control-card">
      <div className="owner-control-heading"><div><Power size={19}/><div><strong>Status website</strong><small>Aktifkan layanan atau tampilkan halaman pemberitahuan.</small></div></div><span className={control.is_active ? "owner-live" : "owner-offline"}>{control.is_active ? "AKTIF" : "NONAKTIF"}</span></div>
      <label className="owner-toggle"><input type="checkbox" checked={control.is_active} onChange={e => setControl(old => ({ ...old, is_active: e.target.checked }))}/><span>{control.is_active ? "Website dapat diakses" : "Website dinonaktifkan"}</span></label>
      <label className="owner-field">Alasan pemberitahuan<select value={control.reason} onChange={e => setControl(old => ({ ...old, reason: e.target.value }))}><option>Maintenance</option><option>Update</option><option>Perbaikan</option><option>Sedang Ada Gangguan</option></select></label>
      <label className="owner-field">Pesan tambahan (opsional)<textarea rows={3} maxLength={500} value={control.message} onChange={e => setControl(old => ({ ...old, message: e.target.value }))} placeholder="Contoh: Kami sedang meningkatkan performa VORTEX."/></label>
      <button className="owner-save" type="button" onClick={() => void saveControl()} disabled={busy}><Save size={15}/> Simpan pengaturan</button>
      <p className="owner-help"><AlertTriangle size={14}/> Status tersimpan di Supabase. Saat dinonaktifkan, pengunjung akan melihat halaman pemberitahuan sesuai alasan yang dipilih.</p>
    </section>
    <section className="owner-user-manager">
      <div className="owner-table-title"><div><h3><Users size={18}/> Manajemen pengguna</h3><p>Cari akun dan atur role Owner, Admin, atau Member.</p></div><span>{users.length} DITAMPILKAN</span></div>
      <div className="owner-user-search"><input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void searchUsers(); }} placeholder="Cari username atau email..."/><button type="button" onClick={() => void searchUsers()} disabled={busy}><Search size={15}/> Cari</button></div>
      <div className="owner-user-list">{users.map(user => <article key={user.id}><div><strong>@{user.username}</strong><small>{user.email}</small></div><select aria-label={"Role @" + user.username} value={user.role} disabled={savingUser === user.id} onChange={e => void changeRole(user, e.target.value)}><option value="member">Member</option><option value="admin">Admin</option><option value="owner">Owner</option></select></article>)}</div>
      <p className="owner-help">Keamanan role aktif: sesi Owner yang sedang digunakan tidak dapat menurunkan role sendiri, dan Owner terakhir tidak dapat diturunkan.</p>
    </section>
  </div>;
}
