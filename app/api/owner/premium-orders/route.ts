import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function authorize(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!url || !key || !token) return { error: "Sesi atau konfigurasi server tidak tersedia.", status: 401 as const };
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "Sesi tidak valid.", status: 401 as const };
  const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profileError) return { error: "Hak akses Owner gagal diverifikasi.", status: 500 as const };
  if (profile?.role !== "owner") return { error: "Akses khusus Owner.", status: 403 as const };
  return { admin, user: data.user };
}

export async function GET(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.admin.from("premium_orders")
    .select("id,user_id,package_days,amount,payment_method,proof_path,status,created_at")
    .eq("status", "pending").order("created_at", { ascending: true }).limit(50);
  if (error) return NextResponse.json({ error: "Daftar pembayaran belum tersedia. Jalankan migration premium.sql." }, { status: 500 });

  const orders = await Promise.all((data || []).map(async order => {
    const [profileResult, signedResult] = await Promise.all([
      auth.admin.from("profiles").select("username,email").eq("id", order.user_id).maybeSingle(),
      auth.admin.storage.from("premium-proofs").createSignedUrl(order.proof_path, 300),
    ]);
    if (profileResult.error) throw new Error("Profil pemesan gagal dimuat.");
    return { ...order, username: profileResult.data?.username || "member", email: profileResult.data?.email || "", proofUrl: signedResult.error ? null : signedResult.data?.signedUrl || null };
  }));
  return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  let payload: { orderId?: string; action?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Data review tidak valid." }, { status: 400 }); }
  if (!payload.orderId || !UUID.test(payload.orderId) || !["approve", "reject"].includes(payload.action || "")) {
    return NextResponse.json({ error: "Pilihan verifikasi tidak valid." }, { status: 400 });
  }
  const { data, error } = await auth.admin.rpc("review_vortex_premium_order", {
    p_order_id: payload.orderId, p_action: payload.action, p_reviewer_id: auth.user.id,
  });
  if (error) return NextResponse.json({ error: error.message.includes("already reviewed") ? "Pesanan sudah diproses." : "Verifikasi gagal diproses." }, { status: 409 });
  await auth.admin.from("owner_activity_logs").insert({ actor_id: auth.user.id, action: "premium_order_" + payload.action, target_type: "premium_order", target_id: payload.orderId, details: payload.action === "approve" ? "Pembayaran Premium disetujui" : "Pembayaran Premium ditolak" });
  return NextResponse.json({ success: true, premiumUntil: data || null });
}
