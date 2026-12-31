import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const PLANS: Record<number, number> = { 7: 4000, 30: 8000, 90: 12000, 365: 20000 };
const METHODS = new Set(["dana", "gopay"]);

async function authorize(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!url || !key || !token) return { error: "Sesi atau konfigurasi server tidak tersedia.", status: 401 as const };
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "Sesi tidak valid. Silakan login kembali.", status: 401 as const };
  return { admin, user: data.user };
}

export async function GET(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.admin.from("premium_orders")
    .select("id,package_days,amount,payment_method,status,created_at,reviewed_at")
    .eq("user_id", auth.user.id).order("created_at", { ascending: false }).limit(20);
  if (error) return NextResponse.json({ error: "Riwayat Premium belum tersedia. Jalankan migration premium.sql." }, { status: 500 });
  return NextResponse.json({ orders: data || [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  let payload: { packageDays?: number; paymentMethod?: string; proofPath?: string };
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Data pesanan tidak valid." }, { status: 400 }); }

  const days = Number(payload.packageDays);
  const method = String(payload.paymentMethod || "");
  const proofPath = String(payload.proofPath || "");
  if (!PLANS[days] || !METHODS.has(method)) return NextResponse.json({ error: method === "qris" ? "Pembayaran QRIS belum diaktifkan karena gambar QRIS resmi belum dipasang Owner." : "Paket atau metode pembayaran tidak valid." }, { status: 400 });
  const proofPattern = new RegExp("^" + auth.user.id + "/[0-9a-f-]{36}\\.(jpg|jpeg|png|webp|pdf)$", "i");
  if (!proofPattern.test(proofPath)) return NextResponse.json({ error: "Lokasi bukti pembayaran tidak valid." }, { status: 400 });

  const { data: proofFiles, error: proofError } = await auth.admin.storage.from("premium-proofs").list(auth.user.id, { search: proofPath.split("/")[1] });
  const filename = proofPath.split("/")[1];
  if (proofError || !proofFiles?.some(file => file.name === filename)) {
    return NextResponse.json({ error: "Bukti pembayaran belum ditemukan. Unggah ulang bukti pembayaran." }, { status: 400 });
  }

  const { data: pending, error: pendingError } = await auth.admin.from("premium_orders").select("id").eq("user_id", auth.user.id).eq("status", "pending").limit(1);
  if (pendingError) return NextResponse.json({ error: "Status pesanan Premium gagal diperiksa. Coba lagi beberapa saat." }, { status: 500 });
  if (pending?.length) return NextResponse.json({ error: "Masih ada pesanan Premium yang menunggu verifikasi. Tunggu keputusan Owner terlebih dahulu." }, { status: 409 });

  const { data, error } = await auth.admin.from("premium_orders").insert({
    user_id: auth.user.id, package_days: days, amount: PLANS[days],
    payment_method: method, proof_path: proofPath, status: "pending",
  }).select("id,package_days,amount,payment_method,status,created_at").single();
  if (error?.code === "23505") return NextResponse.json({ error: "Masih ada pesanan Premium yang menunggu verifikasi. Tunggu keputusan Owner terlebih dahulu." }, { status: 409 });
  if (error) return NextResponse.json({ error: "Pesanan gagal disimpan. Pastikan migration premium.sql sudah dijalankan." }, { status: 500 });
  return NextResponse.json({ order: data }, { status: 201 });
}
