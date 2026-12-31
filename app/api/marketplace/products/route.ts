import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
function adminClient() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url&&key?createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}}):null;
}
async function authUser(request:NextRequest, ownerOnly=false) {
  const admin=adminClient(), token=(request.headers.get("authorization")||"").replace(/^Bearer /,"");
  if(!admin||!token)return {error:"Login atau konfigurasi server tidak tersedia.",status:401 as const};
  const {data,error}=await admin.auth.getUser(token);
  if(error||!data.user)return {error:"Sesi tidak valid. Login kembali.",status:401 as const};
  if(ownerOnly){const {data:profile}=await admin.from("profiles").select("role").eq("id",data.user.id).maybeSingle();if(profile?.role!=="owner")return {error:"Akses khusus Owner.",status:403 as const};}
  return {admin,user:data.user};
}
export async function GET(request:NextRequest){
 const admin=adminClient();if(!admin)return NextResponse.json({error:"Server belum dikonfigurasi."},{status:503});
 const {data,error}=await admin.from("marketplace_products").select("id,name,category,description,price,stock,product_type,delivery_note,created_at").eq("status","active").order("created_at",{ascending:false}).limit(100);
 if(error)return NextResponse.json({error:"Katalog belum tersedia. Jalankan migration marketplace.sql."},{status:500});
 return NextResponse.json({products:data||[]},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:NextRequest){
 const auth=await authUser(request,true);if("error" in auth)return NextResponse.json({error:auth.error},{status:auth.status});
 let body:any;try{body=await request.json()}catch{return NextResponse.json({error:"Data produk tidak valid."},{status:400});}
 const name=String(body.name||"").trim(),category=String(body.category||"").trim(),description=String(body.description||"").trim(),type=String(body.product_type||body.productType||"digital");
 const price=Number(body.price),stock=Number(body.stock);
 if(name.length<3||name.length>90||category.length<2||category.length>40||description.length<10||description.length>1500||!Number.isSafeInteger(price)||price<0||price>100000000||!Number.isSafeInteger(stock)||stock<0||stock>100000||!["digital","service"].includes(type))return NextResponse.json({error:"Periksa nama, kategori, deskripsi, harga, stok, dan tipe produk."},{status:400});
 const payload={name,category,description,price,stock,product_type:type,status:body.status==="draft"?"draft":"active",created_by:auth.user.id,updated_at:new Date().toISOString()};
 const {data,error}=await auth.admin.from("marketplace_products").insert(payload).select("*").single();
 if(error)return NextResponse.json({error:"Produk gagal disimpan."},{status:500});
 await auth.admin.from("owner_activity_logs").insert({actor_id:auth.user.id,action:"marketplace_product_created",target_type:"product",target_id:data.id,details:"Produk diterbitkan: "+name});
 return NextResponse.json({product:data},{status:201});
}
export async function PATCH(request:NextRequest){
 const auth=await authUser(request,true);if("error" in auth)return NextResponse.json({error:auth.error},{status:auth.status});
 let body:any;try{body=await request.json()}catch{return NextResponse.json({error:"Data tidak valid."},{status:400});}
 if(typeof body.id!=="string"||!/^[0-9a-f-]{36}$/i.test(body.id))return NextResponse.json({error:"ID produk tidak valid."},{status:400});
 const allowed:any={updated_at:new Date().toISOString()};
 if(typeof body.status==="string"&&["active","draft","archived"].includes(body.status))allowed.status=body.status;
 if(typeof body.name==="string"){const name=body.name.trim();if(name.length<3||name.length>90)return NextResponse.json({error:"Nama produk harus 3–90 karakter."},{status:400});allowed.name=name;}
 if(typeof body.price==="number"&&Number.isSafeInteger(body.price)&&body.price>=0&&body.price<=100000000)allowed.price=body.price;
 if(typeof body.stock==="number"&&Number.isSafeInteger(body.stock)&&body.stock>=0&&body.stock<=100000)allowed.stock=body.stock;
 const {data,error}=await auth.admin.from("marketplace_products").update(allowed).eq("id",body.id).select("*").maybeSingle();
 if(error||!data)return NextResponse.json({error:"Produk gagal diperbarui."},{status:400});
 return NextResponse.json({product:data});
}
