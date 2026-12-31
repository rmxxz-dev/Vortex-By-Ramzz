import { NextRequest,NextResponse } from "next/server";
import {createClient} from "@supabase/supabase-js";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,token=(request.headers.get("authorization")||"").replace(/^Bearer /,"");
 if(!url||!key||!token)return NextResponse.json({error:"Login diperlukan."},{status:401});
 const admin=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}}),{data,error}=await admin.auth.getUser(token);
 if(error||!data.user)return NextResponse.json({error:"Sesi tidak valid."},{status:401});
 const {data:orders,error:orderError}=await admin.from("marketplace_orders").select("id,product_id,quantity,total_amount,status,created_at,marketplace_products(name,category)").eq("user_id",data.user.id).order("created_at",{ascending:false}).limit(50);
 if(orderError)return NextResponse.json({error:"Riwayat pesanan belum tersedia. Jalankan migration marketplace.sql."},{status:500});
 return NextResponse.json({orders:orders||[]},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:NextRequest){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,token=(request.headers.get("authorization")||"").replace(/^Bearer /,"");
 if(!url||!key||!token)return NextResponse.json({error:"Login diperlukan."},{status:401});
 const admin=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}}),{data,error}=await admin.auth.getUser(token);
 if(error||!data.user)return NextResponse.json({error:"Sesi tidak valid."},{status:401});
 let body:any;try{body=await request.json()}catch{return NextResponse.json({error:"Data pesanan tidak valid."},{status:400});}
 if(typeof body.productId!=="string"||!/^[0-9a-f-]{36}$/i.test(body.productId))return NextResponse.json({error:"Produk tidak valid."},{status:400});
 const quantity=Number(body.quantity);if(!Number.isSafeInteger(quantity)||quantity<1||quantity>20)return NextResponse.json({error:"Jumlah pembelian harus 1–20."},{status:400});
 const {data:product,error:productError}=await admin.from("marketplace_products").select("id,price,stock,status,name").eq("id",body.productId).maybeSingle();
 if(productError||!product||product.status!=="active")return NextResponse.json({error:"Produk tidak tersedia."},{status:404});
 if(product.stock<quantity)return NextResponse.json({error:"Stok tidak mencukupi."},{status:409});
 const {data:order,error:orderError}=await admin.from("marketplace_orders").insert({user_id:data.user.id,product_id:product.id,quantity,total_amount:product.price*quantity,status:"pending"}).select("id,quantity,total_amount,status,created_at").single();
 if(orderError)return NextResponse.json({error:"Pesanan gagal dibuat. Periksa migration marketplace.sql."},{status:500});
 return NextResponse.json({order},{status:201});
}
