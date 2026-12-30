"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, ChevronRight, Package, Search, ShoppingBag, Sparkles, Ticket, Wrench, X } from "lucide-react";

type Product = {id:string;name:string;category:string;desc:string;icon:"app"|"voucher"|"service"|"tool";status:string};
const products:Product[]=[
 {id:"app-kit",name:"APK & Aplikasi",category:"APK & Apps",desc:"Temukan aplikasi dan paket digital pilihan. Detail file dan kompatibilitas akan dicantumkan sebelum produk aktif.",icon:"app",status:"Segera tersedia"},
 {id:"voucher",name:"Voucher Digital",category:"Voucher",desc:"Kategori voucher untuk kebutuhan hiburan dan layanan digital.",icon:"voucher",status:"Segera tersedia"},
 {id:"service",name:"Jasa Digital",category:"Jasa",desc:"Layanan digital dari seller yang terdaftar di Marketplace VORTEX.",icon:"service",status:"Segera tersedia"},
 {id:"creator",name:"Creator Pack",category:"Tools & Assets",desc:"Paket aset dan alat bantu untuk kreator digital.",icon:"tool",status:"Segera tersedia"},
 {id:"game-topup",name:"Top Up & Game",category:"Voucher",desc:"Kategori isi ulang dan kebutuhan game. Produk resmi akan ditampilkan setelah tersedia.",icon:"voucher",status:"Segera tersedia"},
 {id:"design",name:"Desain & Editing",category:"Jasa",desc:"Layanan desain, editing, dan kebutuhan konten digital.",icon:"service",status:"Segera tersedia"}
];
const categories=["Semua","APK & Apps","Voucher","Jasa","Tools & Assets"];
function ProductIcon({kind}:{kind:Product["icon"]}){if(kind==="app")return <Package/>;if(kind==="voucher")return <Ticket/>;if(kind==="service")return <Wrench/>;return <Sparkles/>;}
export default function Marketplace(){
 const [category,setCategory]=useState("Semua"),[query,setQuery]=useState(""),[cart,setCart]=useState<string[]>([]),[detail,setDetail]=useState<Product|null>(null),[showCart,setShowCart]=useState(false);
 const filtered=useMemo(()=>products.filter(p=>(category==="Semua"||p.category===category)&&(p.name+" "+p.desc+" "+p.category).toLowerCase().includes(query.toLowerCase())),[category,query]);
 const cartProducts=products.filter(p=>cart.includes(p.id));
 function add(id:string){setCart(old=>old.includes(id)?old:[...old,id]);}
 return <section className="section marketplace-section" id="marketplace">
  <div className="marketplace-head"><div><div className="section-kicker">02 / VORTEX MARKETPLACE</div><h2>Discover. <span>Collect. Enjoy.</span></h2><p>Temukan produk digital, voucher, aplikasi, dan layanan dalam satu tempat.</p></div><button className="market-cart-button" onClick={()=>setShowCart(true)}><ShoppingBag size={17}/> Keranjang <b>{cart.length}</b></button></div>
  <div className="market-search-row"><label className="market-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari produk atau layanan..."/></label><div className="market-categories">{categories.map(c=><button key={c} className={category===c?"market-category active":"market-category"} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>
  <div className="market-grid">{filtered.map(p=><article className="market-card" key={p.id}><div className={"market-art market-"+p.icon}><ProductIcon kind={p.icon}/><span>VORTEX DIGITAL</span></div><div className="market-card-body"><div className="market-card-meta"><span>{p.category}</span><span className="market-status">{p.status}</span></div><h3>{p.name}</h3><p>{p.desc}</p><div className="market-actions"><button onClick={()=>setDetail(p)}>Detail <ChevronRight size={14}/></button><button className="market-add" onClick={()=>add(p.id)} disabled={cart.includes(p.id)}>{cart.includes(p.id)?<><Check size={14}/> Ditambahkan</>:<>Simpan <ShoppingBag size={14}/></>}</button></div></div></article>)}</div>
  {!filtered.length&&<div className="game-empty">Produk tidak ditemukan. Coba kata kunci atau kategori lain.</div>}
  <div className="market-note"><Sparkles size={17}/><span>Marketplace sedang disiapkan. Katalog ini merupakan tampilan awal; checkout, pembayaran, dan pengiriman produk belum diaktifkan.</span></div>
  {detail&&<div className="market-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setDetail(null)}}><div className="market-dialog"><button className="market-dialog-close" onClick={()=>setDetail(null)}><X/></button><div className="market-dialog-icon"><ProductIcon kind={detail.icon}/></div><span className="section-kicker">{detail.category}</span><h3>{detail.name}</h3><p>{detail.desc}</p><div className="market-detail-status">{detail.status} · Harga akan ditampilkan saat produk aktif.</div><button className="market-add wide" onClick={()=>add(detail.id)} disabled={cart.includes(detail.id)}>{cart.includes(detail.id)?"Sudah disimpan":"Simpan ke keranjang"}</button></div></div>}
  {showCart&&<div className="market-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setShowCart(false)}}><div className="market-dialog market-cart-dialog"><button className="market-dialog-close" onClick={()=>setShowCart(false)}><X/></button><span className="section-kicker">VORTEX / YOUR CART</span><h3>Keranjang belanja</h3>{cartProducts.length?cartProducts.map(p=><div className="market-cart-row" key={p.id}><span>{p.name}<small>{p.status}</small></span><button onClick={()=>setCart(old=>old.filter(id=>id!==p.id))}>Hapus</button></div>):<p>Keranjangmu masih kosong. Simpan produk yang menarik untuk melihatnya di sini.</p>}<div className="market-detail-status">Checkout belum aktif. Produk dan harga final akan tersedia setelah sistem transaksi disiapkan.</div><button className="market-add wide" onClick={()=>setShowCart(false)}>Lanjut jelajahi</button></div></div>}
 </section>;
}
