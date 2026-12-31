"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

type Status = { is_active: boolean; reason?: string; message?: string };
const headings: Record<string, string> = {
  Maintenance: "VORTEX sedang dalam pemeliharaan",
  Update: "VORTEX sedang diperbarui",
  Perbaikan: "VORTEX sedang dalam perbaikan",
  "Sedang Ada Gangguan": "VORTEX sedang mengalami gangguan",
};

export default function SiteStatusGate() {
  const [status, setStatus] = useState<Status>({ is_active: true });
  useEffect(() => {
    let live = true;
    const check = async () => {
      try {
        const response = await fetch("/api/site-status", { cache: "no-store" });
        if (!response.ok) return;
        const result = await response.json();
        if (live) setStatus(result);
      } catch { /* Keep the site available if status cannot be checked. */ }
    };
    void check();
    const timer = window.setInterval(check, 60000);
    return () => { live = false; window.clearInterval(timer); };
  }, []);
  if (status.is_active) return null;
  const reason = status.reason || "Maintenance";
  return <div className="site-maintenance-overlay" role="alert">
    <div className="site-maintenance-card"><div className="site-maintenance-icon"><AlertTriangle size={27}/></div><span>VORTEX / SYSTEM NOTICE</span><h1>{headings[reason] || headings.Maintenance}</h1><p>{status.message || "Kami sedang melakukan peningkatan layanan. Silakan kembali beberapa saat lagi."}</p><small>Mohon maaf atas ketidaknyamanannya.</small><div><RefreshCw size={14}/> Halaman akan memeriksa status secara otomatis.</div></div>
    <span className="site-maintenance-watermark">Website dibuat oleh ramzz</span>
  </div>;
}
