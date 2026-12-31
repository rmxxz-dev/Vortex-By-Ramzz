import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

async function ownerClient(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/, "");
  if (!url || !key || !token) return { error: "Sesi atau konfigurasi server tidak tersedia.", status: 401 as const };
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "Sesi tidak valid. Silakan login kembali.", status: 401 as const };
  const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profileError) return { error: "Gagal memeriksa hak akses.", status: 500 as const };
  if (profile?.role !== "owner") return { error: "Akses khusus Owner.", status: 403 as const };
  return { admin, user: data.user };
}

export async function GET(request: NextRequest) {
  const auth = await ownerClient(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.admin.from("site_control").select("is_active,reason,message,updated_at").eq("id", 1).maybeSingle();
  if (error) return NextResponse.json({ error: "Kontrol website belum tersedia. Jalankan migration owner-control.sql." }, { status: 500 });
  return NextResponse.json({ control: data || { is_active: true, reason: "Maintenance", message: "" } }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: NextRequest) {
  const auth = await ownerClient(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  let payload: { is_active?: boolean; reason?: string; message?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 }); }
  if (typeof payload.is_active !== "boolean") return NextResponse.json({ error: "Status website tidak valid." }, { status: 400 });
  const allowed = ["Maintenance", "Update", "Perbaikan", "Sedang Ada Gangguan"];
  const reason = typeof payload.reason === "string" && allowed.includes(payload.reason) ? payload.reason : "Maintenance";
  const message = typeof payload.message === "string" ? payload.message.trim().slice(0, 500) : "";
  const { data, error } = await auth.admin.from("site_control").upsert({
    id: 1, is_active: payload.is_active, reason, message, updated_at: new Date().toISOString(), updated_by: auth.user.id,
  }).select("is_active,reason,message,updated_at").single();
  if (error) return NextResponse.json({ error: "Pengaturan website gagal disimpan." }, { status: 500 });
  await auth.admin.from("owner_activity_logs").insert({actor_id:auth.user.id,action:"site_control_updated",target_type:"site",target_id:"1",details:payload.is_active?"Website diaktifkan":"Website dinonaktifkan: "+reason});
  return NextResponse.json({ control: data });
}
