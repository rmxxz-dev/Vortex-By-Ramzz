import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function owner(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/, "");
  if (!url || !key) return { error: "Konfigurasi server belum tersedia.", status: 503 as const };
  if (!token) return { error: "Login diperlukan.", status: 401 as const };
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "Sesi tidak valid.", status: 401 as const };
  const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profileError) return { error: "Hak akses Owner gagal diverifikasi.", status: 500 as const };
  if (profile?.role !== "owner") return { error: "Akses khusus Owner.", status: 403 as const };
  return { admin, user: data.user };
}

export async function GET(request: NextRequest) {
  const auth = await owner(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const [productsResult, ordersResult] = await Promise.all([
    auth.admin.from("marketplace_products").select("id,name,category,description,price,stock,status,product_type,created_at").order("created_at", { ascending: false }).limit(100),
    auth.admin.from("marketplace_orders").select("id,user_id,product_id,quantity,total_amount,status,delivery_details,created_at,marketplace_products(name)").order("created_at", { ascending: false }).limit(100),
  ]);
  if (productsResult.error || ordersResult.error) return NextResponse.json({ error: "Data Marketplace belum tersedia. Periksa migration marketplace.sql." }, { status: 500 });
  const orders = await Promise.all((ordersResult.data || []).map(async order => {
    const { data, error } = await auth.admin.from("profiles").select("username,email").eq("id", order.user_id).maybeSingle();
    if (error) throw new Error("Profil pembeli gagal dimuat.");
    return { ...order, username: data?.username || "member", email: data?.email || "" };
  })).catch(() => null);
  if (!orders) return NextResponse.json({ error: "Informasi pembeli gagal dimuat." }, { status: 500 });
  return NextResponse.json({ products: productsResult.data || [], orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  const auth = await owner(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  let body: any;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Data tidak valid." }, { status: 400 }); }
  if (!body || typeof body !== "object" || typeof body.id !== "string" || !UUID.test(body.id)) {
    return NextResponse.json({ error: "ID data tidak valid." }, { status: 400 });
  }

  if (body.type === "product" && ["active", "draft", "archived"].includes(body.status)) {
    const { data, error } = await auth.admin.from("marketplace_products").update({ status: body.status, updated_at: new Date().toISOString() }).eq("id", body.id).select("id").maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Status produk gagal diubah atau produk tidak ditemukan." }, { status: 404 });
    await auth.admin.from("owner_activity_logs").insert({ actor_id: auth.user.id, action: "marketplace_product_status", target_type: "product", target_id: body.id, details: "Status produk: " + body.status });
    return NextResponse.json({ success: true });
  }

  if (body.type === "delivery" && typeof body.details === "string" && body.details.length <= 2000) {
    const { data, error } = await auth.admin.from("marketplace_orders").update({ delivery_details: body.details.trim(), updated_at: new Date().toISOString() }).eq("id", body.id).select("id").maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Detail pengiriman gagal disimpan atau pesanan tidak ditemukan." }, { status: 404 });
    await auth.admin.from("owner_activity_logs").insert({ actor_id: auth.user.id, action: "marketplace_delivery_updated", target_type: "order", target_id: body.id, details: "Detail pengiriman diperbarui" });
    return NextResponse.json({ success: true });
  }

  if (body.type === "order" && ["processing", "completed", "cancelled", "rejected"].includes(body.status)) {
    const { error } = await auth.admin.rpc("update_vortex_marketplace_order_status", { p_order_id: body.id, p_status: body.status });
    if (error) return NextResponse.json({ error: error.message.toLowerCase().includes("already finalized") ? "Pesanan sudah berstatus akhir." : "Status pesanan gagal diubah." }, { status: 409 });
    await auth.admin.from("owner_activity_logs").insert({ actor_id: auth.user.id, action: "marketplace_order_status", target_type: "order", target_id: body.id, details: "Status pesanan: " + body.status });
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: "Perubahan tidak valid." }, { status: 400 });
}
