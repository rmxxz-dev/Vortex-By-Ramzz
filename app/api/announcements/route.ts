import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

async function authorize(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!url || !key || !token) return { error: "Sesi atau konfigurasi server tidak tersedia.", status: 401 as const };
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "Sesi tidak valid. Silakan login kembali.", status: 401 as const };
  const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profileError) return { error: "Gagal memeriksa hak akses.", status: 500 as const };
  return { admin, user: data.user, role: profile?.role || "member" };
}

export async function GET(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.admin.from("announcements").select("id,title,body,created_at").order("created_at", { ascending: false }).limit(30);
  if (error) return NextResponse.json({ error: "Pengumuman belum tersedia. Pastikan SQL notifikasi sudah dijalankan." }, { status: 500 });
  return NextResponse.json({ announcements: data || [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (auth.role !== "owner") return NextResponse.json({ error: "Hanya Owner yang dapat menerbitkan pengumuman." }, { status: 403 });
  let payload: { title?: string; body?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 }); }
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const body = typeof payload.body === "string" ? payload.body.trim() : "";
  if (!title || !body || title.length > 90 || body.length > 1200) return NextResponse.json({ error: "Judul wajib diisi (maksimal 90 karakter) dan isi wajib diisi (maksimal 1.200 karakter)." }, { status: 400 });
  const { data, error } = await auth.admin.from("announcements").insert({ title, body, created_by: auth.user.id }).select("id,title,body,created_at").single();
  if (error) return NextResponse.json({ error: "Pengumuman gagal disimpan." }, { status: 500 });
  await auth.admin.from("owner_activity_logs").insert({ actor_id: auth.user.id, action: "announcement_published", target_type: "announcement", target_id: data.id, details: "Pengumuman diterbitkan: " + title });
  return NextResponse.json({ announcement: data }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (auth.role !== "owner") return NextResponse.json({ error: "Hanya Owner yang dapat menghapus pengumuman." }, { status: 403 });
  let payload: { id?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 }); }
  if (typeof payload.id !== "string" || !/^[0-9a-f-]{36}$/i.test(payload.id)) return NextResponse.json({ error: "ID pengumuman tidak valid." }, { status: 400 });
  const { error } = await auth.admin.from("announcements").delete().eq("id", payload.id);
  if (error) return NextResponse.json({ error: "Pengumuman gagal dihapus." }, { status: 500 });
  await auth.admin.from("owner_activity_logs").insert({ actor_id: auth.user.id, action: "announcement_deleted", target_type: "announcement", target_id: payload.id, details: "Pengumuman dihapus" });
  return NextResponse.json({ success: true });
}
