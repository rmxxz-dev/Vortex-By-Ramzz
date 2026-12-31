import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function authorize(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/, "");
  if (!url || !key || !token) return { error: "Sesi atau konfigurasi server tidak tersedia.", status: 401 as const };
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "Sesi tidak valid.", status: 401 as const };
  const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profileError) return { error: "Gagal memeriksa hak akses.", status: 500 as const };
  if (profile?.role !== "owner") return { error: "Akses khusus Owner.", status: 403 as const };
  return { admin, user: data.user };
}

export async function GET(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const q = (new URL(request.url).searchParams.get("q") || "").trim().replace(/[%,()]/g, " ").replace(/\s+/g, " ").slice(0, 60);
  let query = auth.admin.from("profiles").select("id,username,email,role,created_at").order("created_at", { ascending: false }).limit(50);
  if (q) query = query.or("username.ilike.%"+q+"%,email.ilike.%"+q+"%");
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Daftar pengguna gagal dimuat." }, { status: 500 });
  return NextResponse.json({ users: data || [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  let payload: { userId?: string; role?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 }); }
  if (!payload.userId || !UUID.test(payload.userId) || !["owner","admin","member"].includes(payload.role || "")) {
    return NextResponse.json({ error: "Pengguna atau role tidak valid." }, { status: 400 });
  }
  if (payload.userId === auth.user.id) return NextResponse.json({ error: "Role akun Owner yang sedang digunakan tidak dapat diubah dari sesi ini." }, { status: 400 });
  const { data: target, error: targetError } = await auth.admin.from("profiles").select("id,role").eq("id", payload.userId).maybeSingle();
  if (targetError || !target) return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  if (target.role === "owner" && payload.role !== "owner") {
    const { count, error: countError } = await auth.admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "owner");
    if (countError) return NextResponse.json({ error: "Jumlah Owner aktif gagal diperiksa." }, { status: 500 });
    if ((count ?? 0) <= 1) return NextResponse.json({ error: "Role Owner terakhir tidak dapat diturunkan. Tambahkan Owner lain terlebih dahulu." }, { status: 409 });
  }
  const { error } = await auth.admin.from("profiles").update({ role: payload.role, updated_at: new Date().toISOString() }).eq("id", payload.userId);
  if (error) return NextResponse.json({ error: "Role pengguna gagal diperbarui." }, { status: 500 });
  await auth.admin.from("owner_activity_logs").insert({actor_id:auth.user.id,action:"role_updated",target_type:"user",target_id:payload.userId,details:"Role diubah menjadi "+payload.role});
  return NextResponse.json({ success: true, userId: payload.userId, role: payload.role });
}
