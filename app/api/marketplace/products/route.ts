import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }) : null;
}

async function authUser(request: NextRequest, ownerOnly = false) {
  const admin = adminClient();
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/, "");
  if (!admin || !token) return { error: "Login atau konfigurasi server tidak tersedia.", status: 401 as const };
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return { error: "Sesi tidak valid. Login kembali.", status: 401 as const };
  if (ownerOnly) {
    const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (profileError) return { error: "Hak akses Owner gagal diverifikasi.", status: 500 as const };
    if (profile?.role !== "owner") return { error: "Akses khusus Owner.", status: 403 as const };
  }
  return { admin, user: data.user };
}

export async function GET() {
  const admin = adminClient();
  if (!admin) return NextResponse.json({ error: "Server belum dikonfigurasi." }, { status: 503 });
  const { data, error } = await admin.from("marketplace_products")
    .select("id,name,category,description,price,stock,product_type,delivery_note,created_at")
    .eq("status", "active").order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Katalog Marketplace belum dapat dimuat." }, { status: 500 });
  return NextResponse.json({ products: data || [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const auth = await authUser(request, true);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  let body: any;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Data produk tidak valid." }, { status: 400 }); }
  const name = String(body.name || "").trim();
  const category = String(body.category || "").trim();
  const description = String(body.description || "").trim();
  const type = String(body.product_type || body.productType || "digital");
  const price = Number(body.price);
  const stock = Number(body.stock);
  if (name.length < 3 || name.length > 90 || category.length < 2 || category.length > 40 ||
      description.length < 10 || description.length > 1500 || !Number.isSafeInteger(price) ||
      price < 0 || price > 100000000 || !Number.isSafeInteger(stock) || stock < 0 ||
      stock > 100000 || !["digital", "service"].includes(type) ||
      (body.status !== undefined && !["active", "draft"].includes(body.status))) {
    return NextResponse.json({ error: "Periksa nama, kategori, deskripsi, harga, stok, status, dan tipe produk." }, { status: 400 });
  }
  const payload = {
    name, category, description, price, stock, product_type: type,
    status: body.status === "draft" ? "draft" : "active",
    created_by: auth.user.id, updated_at: new Date().toISOString(),
  };
  const { data, error } = await auth.admin.from("marketplace_products").insert(payload).select("*").single();
  if (error) return NextResponse.json({ error: "Produk gagal disimpan." }, { status: 500 });
  await auth.admin.from("owner_activity_logs").insert({
    actor_id: auth.user.id, action: "marketplace_product_created", target_type: "product",
    target_id: data.id, details: "Produk dibuat: " + name,
  });
  return NextResponse.json({ product: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await authUser(request, true);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  let body: any;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Data tidak valid." }, { status: 400 }); }
  if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) {
    return NextResponse.json({ error: "ID produk tidak valid." }, { status: 400 });
  }
  const allowed: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) {
    if (!["active", "draft", "archived"].includes(body.status)) return NextResponse.json({ error: "Status produk tidak valid." }, { status: 400 });
    allowed.status = body.status;
  }
  if (body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length < 3 || body.name.trim().length > 90)
      return NextResponse.json({ error: "Nama produk harus 3–90 karakter." }, { status: 400 });
    allowed.name = body.name.trim();
  }
  if (body.price !== undefined) {
    if (!Number.isSafeInteger(body.price) || body.price < 0 || body.price > 100000000)
      return NextResponse.json({ error: "Harga produk tidak valid." }, { status: 400 });
    allowed.price = body.price;
  }
  if (body.stock !== undefined) {
    if (!Number.isSafeInteger(body.stock) || body.stock < 0 || body.stock > 100000)
      return NextResponse.json({ error: "Stok produk tidak valid." }, { status: 400 });
    allowed.stock = body.stock;
  }
  if (Object.keys(allowed).length === 1) return NextResponse.json({ error: "Tidak ada perubahan yang dikirim." }, { status: 400 });
  const { data, error } = await auth.admin.from("marketplace_products").update(allowed).eq("id", body.id).select("*").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Produk gagal diperbarui." }, { status: 400 });
  await auth.admin.from("owner_activity_logs").insert({
    actor_id: auth.user.id, action: "marketplace_product_updated", target_type: "product",
    target_id: body.id, details: "Data produk diperbarui: " + data.name,
  });
  return NextResponse.json({ product: data });
}
