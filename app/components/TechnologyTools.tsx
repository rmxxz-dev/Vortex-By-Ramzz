"use client";

import { useMemo, useState } from "react";
import { Calculator, Copy, KeyRound, QrCode, RefreshCw, Type, ArrowLeftRight, LogOut } from "lucide-react";

type Tool = "password" | "calculator" | "text" | "qr" | "convert";

export default function TechnologyTools() {
  const [tool, setTool] = useState<Tool>("password");
  const [length, setLength] = useState(16);
  const [upper, setUpper] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [password, setPassword] = useState("");
  const [calc, setCalc] = useState("");
  const [textValue, setTextValue] = useState("");
  const [qrText, setQrText] = useState("");
  const [from, setFrom] = useState("km");
  const [to, setTo] = useState("mile");
  const [amount, setAmount] = useState("1");
  const [copied, setCopied] = useState(false);

  const items = [
    { id: "password" as Tool, name: "Password Generator", icon: KeyRound },
    { id: "calculator" as Tool, name: "Kalkulator", icon: Calculator },
    { id: "text" as Tool, name: "Text Tools", icon: Type },
    { id: "qr" as Tool, name: "QR Generator", icon: QrCode },
    { id: "convert" as Tool, name: "Unit Converter", icon: ArrowLeftRight },
  ];

  function makePassword() {
    const sets: string[] = ["abcdefghjkmnpqrstuvwxyz"];
    if (upper) sets.push("ABCDEFGHJKLMNPQRSTUVWXYZ");
    if (numbers) sets.push("23456789");
    if (symbols) sets.push("!@#$%&*_-+?");
    const chars = sets.join("");
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    setPassword(Array.from(values, (value) => chars[value % chars.length]).join(""));
    setCopied(false);
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  const result = useMemo(() => {
    try {
      if (!calc.trim()) return "";
      if (!/^[0-9+*/().%\s-]+$/.test(calc)) return "Input tidak valid";
      const tokens = calc.match(/(?:\d+(?:\.\d*)?|\.\d+)|[()+*/%-]/g) || [];
      let pos = 0;
      const expr = (): number => {
        let value = term();
        while (tokens[pos] === "+" || tokens[pos] === "-") {
          const op = tokens[pos++];
          const next = term();
          value = op === "+" ? value + next : value - next;
        }
        return value;
      };
      const term = (): number => {
        let value = factor();
        while (["*", "/", "%"].includes(tokens[pos])) {
          const op = tokens[pos++];
          const next = factor();
          if ((op === "/" || op === "%") && next === 0) throw new Error("Division by zero");
          value = op === "*" ? value * next : op === "/" ? value / next : value % next;
        }
        return value;
      };
      const factor = (): number => {
        if (tokens[pos] === "+") { pos++; return factor(); }
        if (tokens[pos] === "-") { pos++; return -factor(); }
        if (tokens[pos] === "(") {
          pos++;
          const value = expr();
          if (tokens[pos++] !== ")") throw new Error("Missing bracket");
          return value;
        }
        const token = tokens[pos++];
        if (!token || (!/^\d/.test(token) && !/^\./.test(token))) throw new Error("Invalid number");
        return Number(token);
      };
      const value = expr();
      if (pos !== tokens.length || !Number.isFinite(value)) throw new Error("Invalid expression");
      return String(value);
    } catch {
      return "Periksa ekspresi";
    }
  }, [calc]);

  const converted = useMemo(() => {
    const value = Number(amount);
    const factors: Record<string, number> = { km: 1000, mile: 1609.344, m: 1, ft: 0.3048, kg: 1, g: 0.001, lb: 0.453592 };
    const distance = ["km", "mile", "m", "ft"];
    const weight = ["kg", "g", "lb"];
    if (!(distance.includes(from) && distance.includes(to)) && !(weight.includes(from) && weight.includes(to))) return "Satuan tidak sejenis";
    return Number.isFinite(value) ? String(Number((value * factors[from] / factors[to]).toFixed(6))) : "—";
  }, [amount, from, to]);

  const qrUrl = qrText.trim()
    ? "https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=" + encodeURIComponent(qrText)
    : "";

  return (
    <section className="section vortex-tools" id="technology">
      <div className="section-kicker">04 / VORTEX TECH LAB</div>
      <div className="tools-heading">
        <div>
          <h2>Useful tools. <span>Made simple.</span></h2>
          <p>Tools digital praktis yang bisa langsung digunakan, tanpa akun dan tanpa biaya API.</p>
        </div>
        <div className="tools-badge"><span /> 5 TOOLS AVAILABLE</div>
      </div>

      <div className="tools-layout">
        <aside className="tools-menu">
          {items.map(({ id, name, icon: Icon }) => (
            <button key={id} className={tool === id ? "active" : ""} onClick={() => setTool(id)}>
              <Icon size={17} />{name}
            </button>
          ))}
        </aside>

        <div className="tools-workspace">
          {tool === "password" && (
            <>
              <div className="tools-title"><KeyRound /><div><h3>Password Generator</h3><p>Buat kata sandi acak untuk akunmu.</p></div></div>
              <label className="tools-label">Panjang password: {length}</label>
              <input className="tools-range" type="range" min="8" max="40" value={length} onChange={(event) => setLength(Number(event.target.value))} />
              <div className="tools-checks">
                <label><input type="checkbox" checked={upper} onChange={(event) => setUpper(event.target.checked)} /> Huruf besar</label>
                <label><input type="checkbox" checked={numbers} onChange={(event) => setNumbers(event.target.checked)} /> Angka</label>
                <label><input type="checkbox" checked={symbols} onChange={(event) => setSymbols(event.target.checked)} /> Simbol</label>
              </div>
              <button className="tools-primary" onClick={makePassword}><RefreshCw size={16} /> Buat Password</button>
              {password && <div className="tools-output"><code>{password}</code><button onClick={() => copy(password)}><Copy size={15} />{copied ? "Tersalin" : "Salin"}</button></div>}
            </>
          )}

          {tool === "calculator" && (
            <>
              <div className="tools-title"><Calculator /><div><h3>Kalkulator</h3><p>Hitung operasi matematika dasar.</p></div></div>
              <input className="tools-input calc-input" value={calc} onChange={(event) => setCalc(event.target.value)} placeholder="Contoh: (125 + 75) * 2" />
              <div className="tools-result"><small>HASIL</small><strong>{result || "0"}</strong></div>
              <div className="calc-keys">
                {["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "(", ")", "+", "%"].map((key) => (
                  <button key={key} onClick={() => setCalc((value) => value + key)}>{key}</button>
                ))}
                <button onClick={() => setCalc((value) => value.slice(0, -1))}>⌫</button>
                <button onClick={() => setCalc("")}>C</button>
              </div>
            </>
          )}

          {tool === "text" && (
            <>
              <div className="tools-title"><Type /><div><h3>Text Tools</h3><p>Ubah format teks dan hitung karakter.</p></div></div>
              <textarea className="tools-textarea" value={textValue} onChange={(event) => setTextValue(event.target.value)} placeholder="Tulis atau tempel teks di sini..." />
              <div className="text-stats">{textValue.length} karakter · {textValue.trim() ? textValue.trim().split(/\s+/).length : 0} kata</div>
              <div className="tools-button-grid">
                <button onClick={() => setTextValue((value) => value.toUpperCase())}>HURUF BESAR</button>
                <button onClick={() => setTextValue((value) => value.toLowerCase())}>huruf kecil</button>
                <button onClick={() => setTextValue((value) => value.trim().replace(/\s+/g, " "))}>Rapikan spasi</button>
                <button onClick={() => copy(textValue)}><Copy size={14} />{copied ? "Tersalin" : "Salin teks"}</button>
              </div>
            </>
          )}

          {tool === "qr" && (
            <>
              <div className="tools-title"><QrCode /><div><h3>QR Code Generator</h3><p>Buat QR untuk teks, tautan, atau informasi.</p></div></div>
              <textarea className="tools-textarea short" value={qrText} onChange={(event) => setQrText(event.target.value)} placeholder="Masukkan teks atau URL..." />
              {qrUrl ? (
                <div className="qr-preview"><img src={qrUrl} alt="QR Code yang dihasilkan" /><a href={qrUrl} download="vortex-qr.png" target="_blank" rel="noreferrer">Buka / simpan QR</a></div>
              ) : (
                <div className="tools-empty">QR Code akan muncul setelah kamu memasukkan teks.</div>
              )}
              <p className="tools-hint">Pembuatan gambar QR menggunakan layanan QR eksternal. Jangan masukkan data rahasia.</p>
            </>
          )}

          {tool === "convert" && (
            <>
              <div className="tools-title"><ArrowLeftRight /><div><h3>Unit Converter</h3><p>Konversi jarak dan berat.</p></div></div>
              <label className="tools-label">Nilai</label>
              <input className="tools-input" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} />
              <div className="convert-row">
                <select value={from} onChange={(event) => setFrom(event.target.value)}>
                  {["km", "mile", "m", "ft", "kg", "g", "lb"].map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
                <ArrowLeftRight />
                <select value={to} onChange={(event) => setTo(event.target.value)}>
                  {["km", "mile", "m", "ft", "kg", "g", "lb"].map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
              </div>
              <div className="tools-result"><small>HASIL KONVERSI</small><strong>{converted} {to}</strong></div>
            </>
          )}
        </div>
      </div>

      <div className="tools-footnote">Tools berjalan di perangkatmu. Hindari memasukkan informasi pribadi atau rahasia.</div>
    </section>
  );
}
