import path from 'node:path'
import dotenv from 'dotenv'
dotenv.config({path:path.resolve(process.cwd(),'../../.env')})
import express,{ErrorRequestHandler,NextFunction,Request,RequestHandler,Response} from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import {Pool} from 'pg'
import {z} from 'zod'
const app=express(),port=Number(process.env.INVENTORY_SERVICE_PORT||process.env.PORT||4005)
const serviceToken=process.env.SERVICE_AUTH_TOKEN||(process.env.NODE_ENV==='production'?'':'local-development-service-token-change-before-deployment')
const pool=new Pool({host:process.env.POSTGRES_HOST||'localhost',port:Number(process.env.POSTGRES_PORT||5432),database:process.env.POSTGRES_DB||'sameedops',user:process.env.POSTGRES_USER||'sameedops',password:process.env.POSTGRES_PASSWORD,max:10,connectionTimeoutMillis:5000})
app.disable('x-powered-by');app.use(helmet());app.use(express.json({limit:'25kb'}));app.use(morgan(process.env.NODE_ENV==='production'?'combined':'dev'))
type AsyncHandler=(req:Request,res:Response,next:NextFunction)=>Promise<unknown>
function asyncHandler(h:AsyncHandler):RequestHandler{return(req,res,next)=>{void Promise.resolve(h(req,res,next)).catch(next)}}
const internalOnly:RequestHandler=(req,res,next)=>{if(!serviceToken||req.header('x-service-token')!==serviceToken){res.status(403).json({error:'Internal service access required.'});return}next()}
const itemsSchema=z.array(z.object({productId:z.string().trim().min(1).max(40),quantity:z.number().int().min(1).max(10)})).min(1).max(50)
const productIds=['p01','p02','p03','p04','p05','p06','p07','p08','p09','p10','p11','p12']
app.get('/',(_req,res)=>res.json({service:'inventory-service',health:'/health'}))
app.get('/health',asyncHandler(async(_req,res)=>{await pool.query('SELECT 1');res.json({status:'ok',service:'inventory-service',database:'connected',timestamp:new Date().toISOString()})}))
app.get('/inventory',asyncHandler(async(req,res)=>{
  const ids=typeof req.query.ids==='string'?req.query.ids.split(',').map(x=>x.trim()).filter(Boolean).slice(0,50):[]
  const r=ids.length?await pool.query('SELECT product_id AS "productId",available_quantity AS "availableQuantity" FROM inventory.stock_items WHERE product_id=ANY($1::text[]) ORDER BY product_id',[ids]):await pool.query('SELECT product_id AS "productId",available_quantity AS "availableQuantity" FROM inventory.stock_items ORDER BY product_id')
  res.json({items:r.rows})
}))
app.get('/inventory/:productId',asyncHandler(async(req,res)=>{
  const r=await pool.query('SELECT product_id AS "productId",available_quantity AS "availableQuantity" FROM inventory.stock_items WHERE product_id=$1',[String(req.params.productId)])
  if(!r.rows[0]){res.status(404).json({error:'Stock record not found.'});return}res.json({item:r.rows[0]})
}))
app.post('/inventory/reservations',internalOnly,asyncHandler(async(req,res)=>{
  const id=z.string().uuid().safeParse(req.body.reservationId),p=itemsSchema.safeParse(req.body.items)
  if(!id.success||!p.success){res.status(400).json({error:'Invalid inventory reservation request.'});return}
  const items=new Map<string,number>();for(const x of p.data)items.set(x.productId,(items.get(x.productId)||0)+x.quantity)
  const client=await pool.connect()
  try{
    await client.query('BEGIN')
    const existing=await client.query('SELECT status FROM inventory.reservations WHERE id=$1 FOR UPDATE',[id.data])
    if(existing.rows[0]){
      await client.query('ROLLBACK')
      if(existing.rows[0].status==='reserved'||existing.rows[0].status==='committed')res.json({message:'Reservation already exists.',reservationId:id.data,status:existing.rows[0].status})
      else res.status(409).json({error:'This reservation was already released.'})
      return
    }
    await client.query('INSERT INTO inventory.reservations(id,status) VALUES($1,$2)',[id.data,'reserved'])
    for(const [productId,quantity] of [...items.entries()].sort(([a],[b])=>a.localeCompare(b))){
      const stock=await client.query('SELECT available_quantity FROM inventory.stock_items WHERE product_id=$1 FOR UPDATE',[productId])
      if(!stock.rows[0]||Number(stock.rows[0].available_quantity)<quantity){await client.query('ROLLBACK');res.status(409).json({error:'Insufficient stock for product '+productId+'.',productId});return}
      await client.query('UPDATE inventory.stock_items SET available_quantity=available_quantity-$2,updated_at=NOW() WHERE product_id=$1',[productId,quantity])
      await client.query('INSERT INTO inventory.reservation_items(reservation_id,product_id,quantity) VALUES($1,$2,$3)',[id.data,productId,quantity])
    }
    await client.query('COMMIT');res.status(201).json({message:'Stock reserved.',reservationId:id.data,status:'reserved'})
  }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
}))
app.patch('/inventory/reservations/:id/commit',internalOnly,asyncHandler(async(req,res)=>{
  const id=String(req.params.id),r=await pool.query("UPDATE inventory.reservations SET status='committed',updated_at=NOW() WHERE id=$1 AND status='reserved' RETURNING id",[id])
  if(!r.rows[0]){const old=await pool.query('SELECT status FROM inventory.reservations WHERE id=$1',[id]);if(old.rows[0]?.status==='committed'){res.json({message:'Reservation already committed.',status:'committed'});return}res.status(404).json({error:'Active reservation not found.'});return}
  res.json({message:'Reservation committed.',status:'committed'})
}))
app.patch('/inventory/reservations/:id/release',internalOnly,asyncHandler(async(req,res)=>{
  const id=String(req.params.id),client=await pool.connect()
  try{
    await client.query('BEGIN');const r=await client.query('SELECT status FROM inventory.reservations WHERE id=$1 FOR UPDATE',[id])
    if(!r.rows[0]){await client.query('ROLLBACK');res.status(404).json({error:'Reservation not found.'});return}
    if(r.rows[0].status==='released'){await client.query('COMMIT');res.json({message:'Reservation already released.',status:'released'});return}
    if(r.rows[0].status==='committed'){await client.query('ROLLBACK');res.status(409).json({error:'Committed stock cannot be released.'});return}
    const items=await client.query('SELECT product_id,quantity FROM inventory.reservation_items WHERE reservation_id=$1',[id])
    for(const item of items.rows)await client.query('UPDATE inventory.stock_items SET available_quantity=available_quantity+$2,updated_at=NOW() WHERE product_id=$1',[item.product_id,item.quantity])
    await client.query("UPDATE inventory.reservations SET status='released',updated_at=NOW() WHERE id=$1",[id]);await client.query('COMMIT')
    res.json({message:'Reservation released.',status:'released'})
  }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
}))
app.use((_req,res)=>res.status(404).json({error:'Route not found.'}))
const errorHandler:ErrorRequestHandler=(e,_req,res,_next)=>{console.error('[inventory-service] request failed:',e);if(!res.headersSent)res.status(500).json({error:'Internal server error.'})};app.use(errorHandler)
async function start(){
  await pool.query('SELECT 1')
  await pool.query("CREATE SCHEMA IF NOT EXISTS inventory;"+
    "CREATE TABLE IF NOT EXISTS inventory.stock_items(product_id VARCHAR(40) PRIMARY KEY,available_quantity INTEGER NOT NULL DEFAULT 0 CHECK(available_quantity>=0),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());"+
    "CREATE TABLE IF NOT EXISTS inventory.reservations(id UUID PRIMARY KEY,status VARCHAR(20) NOT NULL CHECK(status IN ('reserved','committed','released')),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());"+
    "CREATE TABLE IF NOT EXISTS inventory.reservation_items(id BIGSERIAL PRIMARY KEY,reservation_id UUID NOT NULL REFERENCES inventory.reservations(id) ON DELETE CASCADE,product_id VARCHAR(40) NOT NULL REFERENCES inventory.stock_items(product_id),quantity INTEGER NOT NULL CHECK(quantity>0),UNIQUE(reservation_id,product_id));")
  for(const id of productIds)await pool.query('INSERT INTO inventory.stock_items(product_id,available_quantity) VALUES($1,25) ON CONFLICT(product_id) DO NOTHING',[id])
  app.listen(port,'0.0.0.0',()=>console.log('[inventory-service] listening on port '+port))
}
start().catch(e=>{console.error('[inventory-service] failed to start:',e);process.exit(1)})
process.on('SIGTERM',()=>{void pool.end()});process.on('SIGINT',()=>{void pool.end()})
