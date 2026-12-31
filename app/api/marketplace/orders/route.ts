import { NextRequest,NextResponse } from "next/server";
import {createClient} from "@supabase/supabase-js";
export const dynamic="force-dynamic";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function GET(request:NextRequest){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,token=(request.headers.get("authorization")||"").replace(/^Bearer /,"");
 if(!url||!key||!token)return NextResponse.json({error:"Login diperlukan."},{status:401});
 const admin=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}}),{data,error}=await admin.auth.getUser(token);
 if(error||!data.user)return NextResponse.json({error:"Sesi tidak valid."},{status:401});
 const {data:orders,error:orderError}=await admin.from("marketplace_orders").select("id,product_id,quantity,total_amount,status,delivery_details,created_at,marketplace_products(name,category)").eq("user_id",data.user.id).order("created_at",{ascending:false}).limit(50);
 if(orderError)return NextResponse.json({error:"Riwayat pesanan belum tersedia. Jalankan migration marketplace.sql."},{status:500});
 return NextResponse.json({orders:orders||[]},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:NextRequest){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,token=(request.headers.get("authorization")||"").replace(/^Bearer /,"");
 if(!url||!key||!token)return NextResponse.json({error:"Login diperlukan."},{status:401});
 const admin=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}}),{data,error}=await admin.auth.getUser(token);
 if(error||!data.user)return NextResponse.json({error:"Sesi tidak valid."},{status:401});
 let body:any;try{body=await request.json()}catch{return NextResponse.json({error:"Data pesanan tidak valid."},{status:400});}
 if(typeof body.productId!=="string"||!UUID.test(body.productId))return NextResponse.json({error:"Produk tidak valid."},{status:400});
 const quantity=Number(body.quantity);if(!Number.isSafeInteger(quantity)||quantity<1||quantity>20)return NextResponse.json({error:"Jumlah pembelian harus 1–20."},{status:400});
 const {data:order,error:orderError}=await admin.rpc("create_vortex_marketplace_order",{p_user_id:data.user.id,p_product_id:body.productId,p_quantity:quantity});
 if(orderError){const message=orderError.message||"";const status=message.includes("stock")?409:message.includes("not available")?404:500;return NextResponse.json({error:status===409?"Stok tidak mencukupi.":status===404?"Produk tidak tersedia.":"Pesanan gagal dibuat. Jalankan migration marketplace.sql."},{status});}
 return NextResponse.json({order:Array.isArray(order)?order[0]:order},{status:201});
}
