"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import type { Session } from "@supabase/supabase-js";
import { LockKeyhole, Mail, UserRound, LogIn, UserPlus, LogOut, ShieldCheck, Upload } from "lucide-react";

type Mode = "login" | "register" | "forgot" | "reset";

export default function AccountSystem() {
  const [mode, setMode] = useState<Mode>("login");
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [profile, setProfile] = useState<{ username: string; role: string; avatar_url: string | null; premium_until: string | null; created_at: string | null } | null>(null);
  const [profileMessage, setProfileMessage] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, next) => { setSession(next); if (event === "PASSWORD_RECOVERY") { setMode("reset"); setMessage("Buat password baru untuk akun VORTEX."); } });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) { setProfile(null); setProfileMessage(""); return; }
    let active = true;
    setProfile(null);
    setProfileMessage("");
    supabase.from("profiles").select("username, role, avatar_url, premium_until, created_at").eq("id", session.user.id).single().then(({ data, error }) => {
      if (!active) return;
      if (error || !data) {
        setProfileMessage("Data profil belum berhasil dimuat. Coba muat ulang halaman atau periksa konfigurasi profil Supabase.");
        return;
      }
      setProfile(data);
      setEditUsername(data.username);
      setEditAvatar(data.avatar_url || "");
    });
    return () => { active = false; };
  }, [session?.user.id]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = editUsername.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(value)) { setMessage("Username harus 3–20 karakter, huruf, angka, atau garis bawah."); return; }
    if (avatarFile && (!["image/jpeg", "image/png", "image/webp"].includes(avatarFile.type) || avatarFile.size > 3 * 1024 * 1024)) {
      setMessage("Foto profil harus JPG, PNG, atau WEBP maksimal 3 MB."); return;
    }
    setBusy(true); setMessage("");
    try {
      let avatarUrl = editAvatar.trim() || null;
      if (avatarFile && session?.user.id) {
        const ext = avatarFile.type === "image/jpeg" ? "jpg" : avatarFile.type === "image/png" ? "png" : "webp";
        const path = session.user.id + "/" + crypto.randomUUID() + "." + ext;
        const { error: uploadError } = await supabase.storage.from("profile-avatars").upload(path, avatarFile, { contentType: avatarFile.type, upsert: false });
        if (uploadError) throw new Error("Foto gagal diunggah. Pastikan migration profile-avatars.sql sudah dijalankan. " + uploadError.message);
        avatarUrl = supabase.storage.from("profile-avatars").getPublicUrl(path).data.publicUrl;
      }
      const { data, error } = await supabase.from("profiles").update({ username: value, avatar_url: avatarUrl, updated_at: new Date().toISOString() }).eq("id", session?.user.id).select("username, role, avatar_url, premium_until, created_at").single();
      if (error) throw new Error(error.code === "23505" ? "Username sudah digunakan." : error.message);
      setProfile(data); setEditAvatar(data.avatar_url || ""); setAvatarFile(null); setMessage("Profil berhasil diperbarui.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Profil gagal diperbarui.");
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "reset") {
        if (password.length < 8) throw new Error("Password minimal 8 karakter.");
        if (password !== confirmPassword) throw new Error("Konfirmasi password belum cocok.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword(""); setConfirmPassword(""); setMode("login");
        setMessage("Password berhasil diperbarui. Silakan login dengan password baru.");
      } else if (mode === "register") {
        if (password.length < 8) throw new Error("Password minimal 8 karakter.");
        if (password !== confirmPassword) throw new Error("Konfirmasi password belum cocok.");
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) throw new Error("Username 3–20 karakter, hanya huruf, angka, dan garis bawah.");
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { username: username.trim() }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) setSession(data.session);
        setMessage("Pendaftaran berhasil. Periksa email untuk verifikasi sebelum login.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
        if (error) throw error;
        setMessage("Jika email terdaftar, tautan pemulihan akan dikirim ke email tersebut.");
      } else {
        const response = await fetch("/api/auth/username-login", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: usernameOrEmail, password }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Login gagal.");
        const { error } = await supabase.auth.setSession(result.session);
        if (error) throw error;
        setMessage("Berhasil masuk ke VORTEX.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setMessage("Kamu sudah keluar dari akun.");
  }

  return (
    <section className="section account-section" id="account">
      <div className="section-kicker">VORTEX IDENTITY / ACCOUNT</div>
      <div className="account-layout">
        <div className="account-copy">
          <h2>Satu akun untuk<br /><span>seluruh dunia VORTEX.</span></h2>
          <p>Buat akun untuk menyimpan profil, aktivitas, favorit, dan pengalamanmu. Daftar gratis dengan email aktif.</p>
          <div className="account-points"><span><ShieldCheck size={16}/> Verifikasi email</span><span><LockKeyhole size={16}/> Password terenkripsi oleh Supabase Auth</span></div>
        </div>
        <div className="account-card">
          {session ? (
            <div className="account-signed">
              <div className="vortex-member-card">
                <div className="vortex-member-card-top"><span>VORTEX</span><span>MEMBER IDENTITY</span></div>
                <div className="vortex-member-main">
                  <div className="vortex-member-photo">
                    {profile?.avatar_url ? <img src={profile.avatar_url} alt="Foto profil" /> : <UserRound size={30}/>}
                  </div>
                  <div className="vortex-member-identity">
                    <small>{(profile?.role || "member").toUpperCase()} ACCOUNT</small>
                    <strong>{profile?.username || session.user.user_metadata?.username || "VORTEX Member"}</strong>
                    <span>{session.user.email}</span>
                  </div>
                </div>
                <div className="vortex-member-meta">
                  <div><small>MEMBER ID</small><strong>{session.user.id.slice(0, 8).toUpperCase()}</strong></div>
                  <div><small>STATUS</small><strong className={profile?.premium_until && new Date(profile.premium_until).getTime() > Date.now() ? "premium-active" : ""}>{profile?.premium_until && new Date(profile.premium_until).getTime() > Date.now() ? "PREMIUM" : "FREE MEMBER"}</strong></div>
                </div>
                {profile?.premium_until && new Date(profile.premium_until).getTime() > Date.now() && <div className="vortex-member-validity">Premium aktif sampai {new Date(profile.premium_until).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</div>}
                <div className="vortex-member-card-bottom"><span>PLAY. TRADE. CREATE. EXPLORE.</span><span>BY RAMZZ</span></div>
              </div>
              <span className="account-kicker">VORTEX ACCOUNT ACTIVE</span>
              <h3>Selamat datang!</h3>
              {profileMessage && <p className="account-message" role="status">{profileMessage}</p>}
              <form className="account-profile-form" onSubmit={saveProfile}>
                <label>Username</label>
                <div className="account-input"><UserRound size={16}/><input value={editUsername} onChange={e=>setEditUsername(e.target.value)} maxLength={20} minLength={3} required /></div>
                <label>Foto profil (opsional, JPG/PNG/WEBP maks. 3 MB)</label>
                <label className="account-avatar-upload"><Upload size={16}/><span>{avatarFile ? avatarFile.name : "Pilih foto dari perangkat"}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setAvatarFile(e.target.files?.[0] || null)} /></label>
                <label>Atau gunakan URL foto</label>
                <div className="account-input"><input value={editAvatar} onChange={e=>{setEditAvatar(e.target.value);setAvatarFile(null);}} placeholder="https://..." type="url" /></div>
                <button className="account-submit" type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan Profil"}</button>
              </form>
              <small>{session.user.email}</small>
              <button className="account-submit" type="button" onClick={signOut}><LogOut size={16}/> Keluar</button>
            </div>
          ) : (
            <>
              <div className="account-tabs">
                <button type="button" className={mode === "login" ? "active" : ""} onClick={() => {setMode("login");setMessage("");}}><LogIn size={15}/> Login</button>
                <button type="button" className={mode === "register" ? "active" : ""} onClick={() => {setMode("register");setMessage("");}}><UserPlus size={15}/> Daftar</button>
              </div>
              <span className="account-kicker">{mode === "login" ? "WELCOME BACK" : mode === "register" ? "JOIN THE COMMUNITY" : "ACCOUNT RECOVERY"}</span>
              <h3>{mode === "login" ? "Masuk ke VORTEX" : mode === "register" ? "Buat akun baru" : mode === "reset" ? "Buat password baru" : "Pulihkan password"}</h3>
              <p className="account-subtitle">{mode === "login" ? "Gunakan username atau email dan password." : mode === "register" ? "Isi data berikut untuk memulai." : mode === "reset" ? "Gunakan password baru yang kuat dan belum pernah dipakai." : "Masukkan email yang kamu gunakan saat mendaftar."}</p>
              <form onSubmit={submit}>
                {mode === "register" && <label>Username<div className="account-input"><UserRound size={16}/><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="contoh: ramzz_01" autoComplete="username" required minLength={3} maxLength={20}/></div></label>}
                {(mode === "register" || mode === "forgot") && <label>Email aktif<div className="account-input"><Mail size={16}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="email" required/></div></label>}
                {mode === "login" && <label>Username atau Email<div className="account-input"><UserRound size={16}/><input value={usernameOrEmail} onChange={e=>setUsernameOrEmail(e.target.value)} placeholder="Username atau email" autoComplete="username" required/></div></label>}
                {mode !== "forgot" && <label>Password<div className="account-input"><LockKeyhole size={16}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimal 8 karakter" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8}/></div></label>}
                {(mode === "register" || mode === "reset") && <label>Konfirmasi password<div className="account-input"><LockKeyhole size={16}/><input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Ulangi password" autoComplete="new-password" required minLength={8}/></div></label>}
                {mode === "login" && <button className="account-forgot" type="button" onClick={()=>{setMode("forgot");setMessage("");}}>Lupa password?</button>}
                <button className="account-submit" disabled={busy} type="submit">{busy ? "Memproses..." : mode === "login" ? "Login" : mode === "register" ? "Buat akun" : mode === "reset" ? "Simpan password baru" : "Kirim tautan pemulihan"}</button>
              </form>
              {message && <p className="account-message" role="status">{message}</p>}
              {mode === "forgot" && <button className="account-forgot" type="button" onClick={()=>{setMode("login");setMessage("");}}>Kembali ke login</button>}
              {mode === "register" && <p className="account-terms">Dengan mendaftar, kamu menyetujui penggunaan layanan VORTEX.</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
