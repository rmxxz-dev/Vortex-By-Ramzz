import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";

  if (!url || !serviceKey || !token) {
    return NextResponse.json({ error: "Konfigurasi server atau sesi tidak tersedia." }, { status: 401 });
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Sesi tidak valid. Silakan login kembali." }, { status: 401 });
  }

  const { data: requester, error: profileError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json({ error: "Gagal membaca profil Owner: " + profileError.message }, { status: 500 });
  }

  if (requester?.role !== "owner") {
    return NextResponse.json({ error: `Role akun saat ini: ${requester?.role || "belum ada"}. Dashboard hanya untuk role owner.` }, { status: 403 });
  }

  const [all, owners, admins, members, recent, marketplaceOrders, pendingPremium] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "owner"),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin"),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "member"),
    admin.from("profiles").select("id, username, email, role, created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("marketplace_orders").select("id", { count: "exact", head: true }),
    admin.from("premium_orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const queryError = all.error || owners.error || admins.error || members.error || recent.error || marketplaceOrders.error || pendingPremium.error;
  if (queryError) {
    return NextResponse.json({ error: "Gagal mengambil data dashboard. Pastikan migration Marketplace dan Premium sudah dijalankan dengan benar." }, { status: 500 });
  }

  return NextResponse.json({
    stats: {
      total: all.count ?? 0,
      owners: owners.count ?? 0,
      admins: admins.count ?? 0,
      members: members.count ?? 0,
      marketplaceOrders: marketplaceOrders.count ?? 0,
      pendingPremium: pendingPremium.count ?? 0,
    },
    recentUsers: recent.data ?? [],
  });
}
