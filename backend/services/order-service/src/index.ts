import path from 'node:path'
import dotenv from 'dotenv'
dotenv.config({path:path.resolve(process.cwd(),'../../.env')})
import {randomUUID} from 'node:crypto'
import express,{ErrorRequestHandler,NextFunction,Request,RequestHandler,Response} from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import {Pool} from 'pg'
import {z} from 'zod'
const app=express(),port=Number(process.env.ORDER_SERVICE_PORT||process.env.PORT||4003)
const token=process.env.SERVICE_AUTH_TOKEN||(process.env.NODE_ENV==='production'?'':'local-development-service-token-change-before-deployment')
const userUrl=process.env.USER_SERVICE_URL||'http://localhost:4001',productUrl=process.env.PRODUCT_SERVICE_URL||'http://localhost:4002'
const inventoryUrl=process.env.INVENTORY_SERVICE_URL||'http://localhost:4005',paymentUrl=process.env.PAYMENT_SERVICE_URL||'http://localhost:4004',notifyUrl=process.env.NOTIFICATION_SERVICE_URL||'http://localhost:4006'
const pool=new Pool({host:process.env.POSTGRES_HOST||'localhost',port:Number(process.env.POSTGRES_PORT||5432),database:process.env.POSTGRES_DB||'sameedops',user:process.env.POSTGRES_USER||'sameedops',password:process.env.POSTGRES_PASSWORD,max:10,connectionTimeoutMillis:5000})
app.disable('x-powered-by');app.use(helmet());app.use(express.json({limit:'25kb'}));app.use(morgan(process.env.NODE_ENV==='production'?'combined':'dev'))
type AsyncHandler=(req:Request,res:Response,next:NextFunction)=>Promise<unknown>
function asyncHandler(h:AsyncHandler):RequestHandler{return(req,res,next)=>{void Promise.resolve(h(req,res,next)).catch(next)}}
type Customer={id:string;fullName:string;email:string;phone:string|null}
type Address={id:string;label:string;fullName:string;phone:string;addressLine1:string;addressLine2:string|null;city:string;state:string;postalCode:string;country:string;isDefault:boolean}
type Product={id:string;name:string;image:string;price:number;category:string;brand:string}
async function customer(req:Request):Promise<Customer|null>{
 const cookie=req.header('cookie');if(!cookie)return null
 try{const r=await fetch(userUrl+'/users/me',{headers:{cookie}});if(!r.ok)return null;const d=await r.json() as {user?:Customer};return d.user||null}catch{return null}
}
async function addresses(req:Request):Promise<Address[]|null>{
 const cookie=req.header('cookie');if(!cookie)return null
 try{const r=await fetch(userUrl+'/users/addresses',{headers:{cookie}});if(!r.ok)return null;const d=await r.json() as {addresses?:Address[]};return d.addresses||null}catch{return null}
}
async function internal<T>(url:string,method:string,body?:unknown):Promise<T>{
 const r=await fetch(url,{method,headers:{'Content-Type':'application/json','x-service-token':token},body:body===undefined?undefined:JSON.stringify(body)})
 const d=await r.json().catch(()=>({})) as {error?:string}&T
 if(!r.ok)throw new Error(d.error||'Internal service request failed with status '+r.status);return d
}
function shape(row:Record<string,any>,items:Record<string,any>[]){
 const address=typeof row.address_snapshot==='string'?JSON.parse(row.address_snapshot):row.address_snapshot
 return {id:row.order_number,createdAt:row.created_at,status:'Placed',paymentMethod:row.payment_method,paymentStatus:row.payment_status,deliveryMethod:row.delivery_method,address,
  lines:items.map(i=>({id:i.product_id,name:i.product_name,image:i.product_image,price:Number(i.unit_price),quantity:Number(i.quantity)})),
  subtotal:Number(row.subtotal),shipping:Number(row.shipping),total:Number(row.total)}
}
async function load(row:Record<string,any>){const r=await pool.query('SELECT product_id,product_name,product_image,unit_price,quantity FROM order_service.order_items WHERE order_id=$1 ORDER BY id',[row.id]);return shape(row,r.rows)}
const schema=z.object({addressId:z.string().uuid(),deliveryMethod:z.enum(['standard','express','next-day']),paymentMethod:z.enum(['Cash on Delivery','Demo online payment']),items:z.array(z.object({productId:z.string().trim().min(1).max(40),quantity:z.number().int().min(1).max(10)})).min(1).max(30)})
app.get('/',(_req,res)=>res.json({service:'order-service',health:'/health'}))
app.get('/health',asyncHandler(async(_req,res)=>{await pool.query('SELECT 1');res.json({status:'ok',service:'order-service',database:'connected',timestamp:new Date().toISOString()})}))
app.get('/orders',asyncHandler(async(req,res)=>{
 const user=await customer(req);if(!user){res.status(401).json({error:'Please log in to view your orders.'});return}
 const r=await pool.query('SELECT id,order_number,created_at,payment_method,payment_status,delivery_method,address_snapshot,subtotal,shipping,total FROM order_service.orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',[user.id])
 res.json({orders:await Promise.all(r.rows.map(load))})
}))
app.get('/orders/:orderNumber',asyncHandler(async(req,res)=>{
 const user=await customer(req);if(!user){res.status(401).json({error:'Please log in to view this order.'});return}
 const r=await pool.query('SELECT id,order_number,created_at,payment_method,payment_status,delivery_method,address_snapshot,subtotal,shipping,total FROM order_service.orders WHERE order_number=$1 AND user_id=$2',[String(req.params.orderNumber),user.id])
 if(!r.rows[0]){res.status(404).json({error:'Order not found.'});return}res.json({order:await load(r.rows[0])})
}))
app.post('/orders',asyncHandler(async(req,res)=>{
 const user=await customer(req);if(!user){res.status(401).json({error:'Please log in before placing an order.'});return}
 const p=schema.safeParse(req.body);if(!p.success){res.status(400).json({error:'Invalid checkout details.',details:p.error.flatten().fieldErrors});return}
 const input=p.data,accountAddresses=await addresses(req),address=accountAddresses?.find(a=>a.id===input.addressId)
 if(!address){res.status(400).json({error:'Choose a saved delivery address from your account.'});return}
 const qs=new URLSearchParams({ids:input.items.map(i=>i.productId).join(',')})
 const pr=await fetch(productUrl+'/products?'+qs.toString());if(!pr.ok){res.status(503).json({error:'Product catalogue is temporarily unavailable.'});return}
 const pd=await pr.json() as {products:Product[]},map=new Map(pd.products.map(i=>[i.id,i]))
 if(input.items.some(i=>!map.has(i.productId))){res.status(400).json({error:'One or more selected products are unavailable.'});return}
 const lines=input.items.map(i=>({...map.get(i.productId)!,quantity:i.quantity}))
 const subtotal=lines.reduce((s,i)=>s+Number(i.price)*i.quantity,0)
 const shipping=input.deliveryMethod==='standard'?(subtotal>=4999?0:199):input.deliveryMethod==='express'?399:799
 const total=subtotal+shipping,orderId=randomUUID(),orderNumber='SOPS-'+orderId.replace(/-/g,'').slice(0,8).toUpperCase()
 let paymentId:string|null=null
 await internal(inventoryUrl+'/inventory/reservations','POST',{reservationId:orderId,items:lines.map(i=>({productId:i.id,quantity:i.quantity}))})
 try{
  const payment=await internal<{payment:{id:string}}>(paymentUrl+'/payments','POST',{orderId,userId:user.id,amount:total,method:input.paymentMethod})
  paymentId=payment.payment.id
  const addressSnapshot={id:address.id,label:address.label,fullName:address.fullName,phone:address.phone,line1:address.addressLine1,line2:address.addressLine2||'',city:address.city,state:address.state,country:address.country,postalCode:address.postalCode,isDefault:address.isDefault}
  const paymentStatus=input.paymentMethod==='Cash on Delivery'?'Due on delivery':'Pending — demo payment not processed'
  const client=await pool.connect()
  try{
   await client.query('BEGIN')
   const saved=await client.query('INSERT INTO order_service.orders(id,order_number,user_id,status,delivery_method,payment_method,payment_status,payment_id,address_snapshot,subtotal,shipping,total) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12) RETURNING id,order_number,created_at,payment_method,payment_status,delivery_method,address_snapshot,subtotal,shipping,total',
    [orderId,orderNumber,user.id,'placed',input.deliveryMethod,input.paymentMethod,paymentStatus,paymentId,JSON.stringify(addressSnapshot),subtotal,shipping,total])
   for(const i of lines)await client.query('INSERT INTO order_service.order_items(order_id,product_id,product_name,product_image,unit_price,quantity) VALUES($1,$2,$3,$4,$5,$6)',[orderId,i.id,i.name,i.image,i.price,i.quantity])
   await client.query('COMMIT')
   const result=await load(saved.rows[0])
   await internal(inventoryUrl+'/inventory/reservations/'+orderId+'/commit','PATCH').catch(()=>undefined)
   await internal(notifyUrl+'/notifications','POST',{userId:user.id,type:'order',title:'Your order has been placed',body:'Order '+orderNumber+' was recorded successfully.',referenceId:orderNumber}).catch(e=>console.warn('[order-service] notification was not saved:',e))
   res.status(201).json({message:'Order placed successfully.',order:result})
  }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 }catch(e){
  await internal(inventoryUrl+'/inventory/reservations/'+orderId+'/release','PATCH').catch(()=>undefined)
  if(paymentId)await internal(paymentUrl+'/payments/'+paymentId+'/cancel','PATCH').catch(()=>undefined)
  throw e
 }
}))
app.use((_req,res)=>res.status(404).json({error:'Route not found.'}))
const errorHandler:ErrorRequestHandler=(e,_req,res,_next)=>{console.error('[order-service] request failed:',e);if(!res.headersSent)res.status(500).json({error:e instanceof Error?e.message:'Internal server error.'})};app.use(errorHandler)
async function start(){
 await pool.query('SELECT 1')
 await pool.query("CREATE SCHEMA IF NOT EXISTS order_service;"+
 'CREATE TABLE IF NOT EXISTS order_service.orders(id UUID PRIMARY KEY,order_number VARCHAR(20) NOT NULL UNIQUE,user_id UUID NOT NULL,status VARCHAR(20) NOT NULL,delivery_method VARCHAR(30) NOT NULL,payment_method VARCHAR(40) NOT NULL,payment_status VARCHAR(80) NOT NULL,payment_id UUID,address_snapshot JSONB NOT NULL,subtotal NUMERIC(12,2) NOT NULL,shipping NUMERIC(12,2) NOT NULL,total NUMERIC(12,2) NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());'+
 'CREATE TABLE IF NOT EXISTS order_service.order_items(id BIGSERIAL PRIMARY KEY,order_id UUID NOT NULL REFERENCES order_service.orders(id) ON DELETE CASCADE,product_id VARCHAR(40) NOT NULL,product_name VARCHAR(160) NOT NULL,product_image TEXT NOT NULL,unit_price NUMERIC(12,2) NOT NULL,quantity INTEGER NOT NULL CHECK(quantity>0));'+
 'CREATE INDEX IF NOT EXISTS idx_orders_user_created ON order_service.orders(user_id,created_at DESC);')
 app.listen(port,'0.0.0.0',()=>console.log('[order-service] listening on port '+port))
}
start().catch(e=>{console.error('[order-service] failed to start:',e);process.exit(1)})
process.on('SIGTERM',()=>{void pool.end()});process.on('SIGINT',()=>{void pool.end()})
