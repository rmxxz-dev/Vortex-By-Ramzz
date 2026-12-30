"use client";

import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { Clock3, Crown, FileUp, QrCode, Wallet } from "lucide-react";

const plans = [
  { days: 7, price: 4000, label: "7 Hari" },
  { days: 30, price: 8000, label: "30 Hari", popular: true },
  { days: 90, price: 12000, label: "90 Hari" },
  { days: 365, price: 20000, label: "365 Hari", best: true },
];
type Order = { id: string; package_days: number; amount: number; payment_method: string; status: string; created_at: string };

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");

export default function PremiumCenter() {
  const [token, setToken] = useState("");
  const [selected, setSelected] = useState(30);
  const [method, setMethod] = useState("dana");
  const [file, setFile] = useState<File | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadOrders = useCallback(async (accessToken: string) => {
    const response = await fetch("/api/premium/orders", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    const result = await response.json();
    if (response.ok) setOrders(result.orders || []);
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      const accessToken = data.session?.access_token || "";
      if (active) { setToken(accessToken); if (accessToken) void loadOrders(accessToken); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const accessToken = session?.access_token || "";
      setToken(accessToken);
      if (accessToken) void loadOrders(accessToken); else setOrders([]);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [loadOrders]);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0] || null;
    setMessage("");
    if (chosen && (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(chosen.type) || chosen.size > 5 * 1024 * 1024)) {
      setFile(null); event.target.value = ""; setMessage("Gunakan JPG, PNG, WEBP, atau PDF maksimal 5 MB."); return;
    }
    setFile(chosen);
  }

  async function submit() {
    if (!token) { setMessage("Login terlebih dahulu untuk membeli Premium."); return; }
    if (!file) { setMessage("Pilih bukti pembayaran terlebih dahulu."); return; }
    setBusy(true); setMessage("");
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) throw new Error("Sesi login tidak valid. Login ulang.");
      const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "pdf";
      const path = `${userData.user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("premium-proofs").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error("Bukti gagal diunggah. Pastikan migration premium.sql sudah dijalankan. " + uploadError.message);
      const response = await fetch("/api/premium/orders", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ packageDays: selected, paymentMethod: method, proofPath: path }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Pesanan gagal dibuat.");
      setFile(null); setMessage("Pesanan berhasil dikirim. Tunggu verifikasi Owner.");
      await loadOrders(token);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Terjadi kesalahan saat membuat pesanan.");
    } finally { setBusy(false); }
  }

  return (
    <section className="section premium-center" id="premium">
      <div className="section-kicker">VORTEX MEMBERSHIP / PREMIUM</div>
      <div className="premium-center-heading"><div><span className="premium-crown"><Crown/></span><h2>Upgrade to <span>Premium.</span></h2><p>Dukung VORTEX dan buka pengalaman tambahan. Keunggulan permainan tetap adil untuk semua.</p></div><span className="premium-secure">MEMBERSHIP PLANS</span></div>
      <div className="premium-plan-grid">
        {plans.map(plan => <button type="button" key={plan.days} onClick={() => setSelected(plan.days)} className={selected === plan.days ? "premium-plan selected" : "premium-plan"}>
          {plan.popular && <small className="plan-tag">POPULAR</small>}{plan.best && <small className="plan-tag">BEST VALUE</small>}
          <span>{plan.label}</span><strong>{rupiah(plan.price)}</strong><small>Masa aktif {plan.days} hari</small>
        </button>)}
      </div>
      <div className="premium-checkout">
        <div className="premium-checkout-info"><h3><Wallet size={18}/> Pembayaran</h3><p>Transfer sesuai nominal paket yang dipilih. Pastikan nominal tepat; selisih pembayaran perlu dikonfirmasi kepada Owner.</p>
          <div className="premium-methods">
            <button type="button" className={method === "dana" ? "active" : ""} onClick={() => setMethod("dana")}>DANA</button>
            <button type="button" className={method === "gopay" ? "active" : ""} onClick={() => setMethod("gopay")}>GoPay</button>
            <button type="button" className={method === "qris" ? "active" : ""} onClick={() => setMethod("qris")}><QrCode size={14}/> QRIS</button>
          </div>
          {method === "dana" && <div className="premium-destination"><small>TRANSFER DANA KE</small><strong>083115428307</strong><span>Pastikan nama penerima sesuai dengan aplikasi sebelum transfer.</span></div>}
          {method === "gopay" && <div className="premium-destination"><small>TRANSFER GOPAY KE</small><strong>0895637271470</strong><span>Atas nama pemilik VORTEX</span></div>}
          {method === "qris" && <div className="premium-qris-placeholder"><QrCode size={32}/><strong>QRIS resmi belum diunggah</strong><span>Metode QRIS akan aktif setelah Owner memasang gambar QRIS yang valid.</span></div>}
          <div className="premium-selected-total"><span>Total pembayaran</span><strong>{rupiah(plans.find(p => p.days === selected)!.price)}</strong></div>
        </div>
        <div className="premium-proof">
          <h3><FileUp size={18}/> Kirim bukti pembayaran</h3>
          <p>Format JPG, PNG, WEBP, atau PDF. Maksimal 5 MB. Bukti hanya dapat diakses oleh akunmu dan Owner untuk verifikasi.</p>
          <label className="premium-file-label"><FileUp size={17}/><span>{file ? file.name : "Pilih file bukti pembayaran"}</span><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={chooseFile}/></label>
          <button type="button" className="premium-submit" disabled={busy || !file || !token || method === "qris"} onClick={() => void submit()}>{busy ? "Mengirim pesanan..." : "Kirim Pesanan Premium"}</button>
          {!token && <small className="premium-login-note">Login terlebih dahulu untuk melakukan pembelian.</small>}
          {message && <p className="premium-feedback" role="status">{message}</p>}
        </div>
      </div>
      <div className="premium-order-history"><h3><Clock3 size={17}/> Riwayat pembelian</h3>{!token ? <p>Login untuk melihat riwayat pesanan.</p> : orders.length === 0 ? <p>Belum ada pesanan Premium.</p> : orders.map(order => <article key={order.id}><div><strong>{order.package_days} hari · {rupiah(order.amount)}</strong><small>{new Date(order.created_at).toLocaleString("id-ID")} · {order.payment_method.toUpperCase()}</small></div><span className={"premium-status " + order.status}>{order.status === "pending" ? "Menunggu verifikasi" : order.status === "approved" ? "Disetujui" : "Ditolak"}</span></article>)}</div>
    </section>
  );
}
