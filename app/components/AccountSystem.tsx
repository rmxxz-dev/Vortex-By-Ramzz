"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import type { Session } from "@supabase/supabase-js";
import { LockKeyhole, Mail, UserRound, LogIn, UserPlus, LogOut, ShieldCheck } from "lucide-react";

type Mode = "login" | "register" | "forgot";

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
  const [profile, setProfile] = useState<{ username: string; role: string; avatar_url: string | null } | null>(null);
  const [editUsername, setEditUsername] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) { setProfile(null); return; }
    let active = true;
    supabase.from("profiles").select("username, role, avatar_url").eq("id", session.user.id).single().then(({ data }) => {
      if (active && data) { setProfile(data); setEditUsername(data.username); }
    });
    return () => { active = false; };
  }, [session?.user.id]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = editUsername.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(value)) { setMessage("Username harus 3–20 karakter, huruf, angka, atau garis bawah."); return; }
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("profiles").update({ username: value, updated_at: new Date().toISOString() }).eq("id", session?.user.id).select("username, role, avatar_url").single();
    setBusy(false);
    if (error) setMessage(error.code === "23505" ? "Username sudah digunakan." : error.message);
    else { setProfile(data); setMessage("Profil berhasil diperbarui."); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "register") {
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
              <div className="account-avatar"><UserRound size={30}/></div>
              <span className="account-kicker">VORTEX ACCOUNT ACTIVE</span>
              <h3>Selamat datang!</h3>
              <p>{session.user.user_metadata?.username || session.user.email}</p>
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
              <h3>{mode === "login" ? "Masuk ke VORTEX" : mode === "register" ? "Buat akun baru" : "Pulihkan password"}</h3>
              <p className="account-subtitle">{mode === "login" ? "Gunakan username atau email dan password." : mode === "register" ? "Isi data berikut untuk memulai." : "Masukkan email yang kamu gunakan saat mendaftar."}</p>
              <form onSubmit={submit}>
                {mode === "register" && <label>Username<div className="account-input"><UserRound size={16}/><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="contoh: ramzz_01" autoComplete="username" required minLength={3} maxLength={20}/></div></label>}
                {(mode === "register" || mode === "forgot") && <label>Email aktif<div className="account-input"><Mail size={16}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="email" required/></div></label>}
                {mode === "login" && <label>Username atau Email<div className="account-input"><UserRound size={16}/><input value={usernameOrEmail} onChange={e=>setUsernameOrEmail(e.target.value)} placeholder="Username atau email" autoComplete="username" required/></div></label>}
                {mode !== "forgot" && <label>Password<div className="account-input"><LockKeyhole size={16}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimal 8 karakter" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8}/></div></label>}
                {mode === "register" && <label>Konfirmasi password<div className="account-input"><LockKeyhole size={16}/><input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Ulangi password" autoComplete="new-password" required minLength={8}/></div></label>}
                {mode === "login" && <button className="account-forgot" type="button" onClick={()=>{setMode("forgot");setMessage("");}}>Lupa password?</button>}
                <button className="account-submit" disabled={busy} type="submit">{busy ? "Memproses..." : mode === "login" ? "Login" : mode === "register" ? "Buat akun" : "Kirim tautan pemulihan"}</button>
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
