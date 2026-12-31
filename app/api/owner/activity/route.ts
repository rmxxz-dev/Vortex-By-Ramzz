import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";

  if (!url || !key || !token) {
    return NextResponse.json({ error: "Sesi atau konfigurasi server tidak tersedia." }, { status: 401 });
  }

  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json({ error: "Gagal memeriksa hak akses Owner." }, { status: 500 });
  }
  if (profile?.role !== "owner") {
    return NextResponse.json({ error: "Akses khusus Owner." }, { status: 403 });
  }

  const { data: logs, error: logError } = await admin
    .from("owner_activity_logs")
    .select("id,action,target_type,target_id,details,created_at")
    .order("created_at", { ascending: false })
    .limit(40);

  if (logError) {
    return NextResponse.json({ error: "Log aktivitas belum tersedia. Jalankan migration owner-control.sql versi terbaru." }, { status: 500 });
  }

  return NextResponse.json({ logs: logs || [] }, { headers: { "Cache-Control": "no-store" } });
}
