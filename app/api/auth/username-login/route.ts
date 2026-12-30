import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();
    if (typeof username !== "string" || typeof password !== "string" || !username.trim() || !password) {
      return NextResponse.json({ error: "Masukkan username/email dan password." }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) {
      return NextResponse.json({ error: "Konfigurasi autentikasi di server belum lengkap." }, { status: 503 });
    }

    let email = username.trim();
    if (!email.includes("@")) {
      const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await admin.from("profiles").select("email").ilike("username", email).maybeSingle();
      if (error || !data?.email) {
        return NextResponse.json({ error: "Username atau password tidak cocok." }, { status: 401 });
      }
      email = data.email;
    }

    const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await auth.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      return NextResponse.json({ error: "Username/email atau password tidak cocok." }, { status: 401 });
    }
    return NextResponse.json({ session: data.session });
  } catch {
    return NextResponse.json({ error: "Permintaan login tidak dapat diproses." }, { status: 400 });
  }
}
