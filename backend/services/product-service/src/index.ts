import path from 'node:path'
import dotenv from 'dotenv'
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') })
import express, { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { Pool } from 'pg'
import { z } from 'zod'

const app = express()
const port = Number(process.env.PRODUCT_SERVICE_PORT || process.env.PORT || 4002)
const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost', port: Number(process.env.POSTGRES_PORT || 5432),
  database: process.env.POSTGRES_DB || 'sameedops', user: process.env.POSTGRES_USER || 'sameedops',
  password: process.env.POSTGRES_PASSWORD, max: 10, connectionTimeoutMillis: 5000,
})
app.disable('x-powered-by')
app.use(helmet())
app.use(express.json({ limit: '25kb' }))
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>
function asyncHandler(handler: AsyncHandler): RequestHandler {
  return (req, res, next) => { void Promise.resolve(handler(req, res, next)).catch(next) }
}
const seed = [
  ['p01','Nova X15 Pro Smartphone','Smartphones','Nova',72999,82999,4.8,1248,'BESTSELLER','https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=85','A brilliant AMOLED display, pro-grade camera system and all-day battery in a refined flagship design.'],
  ['p02','VertexBook Pro 16','Laptops','Vertex',124999,139999,4.9,862,'TOP RATED','https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85','A powerful, lightweight laptop built for creative work, development and everyday productivity.'],
  ['p03','Sonara ANC 700 Headphones','Audio','Sonara',22999,27999,4.7,2140,'SALE','https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85','Immersive wireless sound with adaptive noise cancellation and soft all-day comfort.'],
  ['p04','Pulse Watch 4','Smart Watches','Pulse',15999,18999,4.6,934,null,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85','Track activity, stay connected and keep your day in view with a crisp always-on display.'],
  ['p05','Lumen Studio Mirrorless Camera','Electronics','Lumen',89999,99999,4.8,402,'NEW','https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=85','Capture the moment with detailed stills, advanced autofocus and high-resolution video.'],
  ['p06','Arcadia Wireless Controller','Gaming','Arcadia',6499,7999,4.5,710,null,'https://images.unsplash.com/photo-1592840496694-26d035b52b48?auto=format&fit=crop&w=900&q=85','Responsive controls, comfortable ergonomics and low-latency wireless play.'],
  ['p07','Lumen Home Smart Speaker','Audio','Lumen',8499,10999,4.4,1890,'POPULAR','https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85','Room-filling audio for music, podcasts and a connected home experience.'],
  ['p08','Volt Mechanical Keyboard','Accessories','Volt',8999,10999,4.7,870,null,'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85','A compact mechanical keyboard with tactile feedback and a clean, durable finish.'],
  ['p09','Nova Tab 11','Electronics','Nova',34999,39999,4.7,733,null,'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=900&q=85','A vivid tablet for streaming, reading, sketching and focused work on the move.'],
  ['p10','Volt 20,000mAh Power Bank','Accessories','Volt',3999,5499,4.6,5210,'VALUE PICK','https://images.unsplash.com/photo-1609592806596-b43bada8aee2?auto=format&fit=crop&w=900&q=85','High-capacity portable power with fast USB-C charging for your everyday devices.'],
  ['p11','Kairo Smart Air Purifier','Home Appliances','Kairo',18999,22999,4.5,516,null,'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=900&q=85','Quiet, intelligent air care with simple controls and a compact home-friendly design.'],
  ['p12','Sonara True Wireless Buds','Audio','Sonara',6999,8999,4.6,1660,null,'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=85','Pocket-sized true wireless earbuds with clear calls and a comfortable secure fit.']
] as const
function mapProduct(r: Record<string, unknown>) {
  return { id:String(r.id), name:String(r.name), category:String(r.category), brand:String(r.brand),
    price:Number(r.price), oldPrice:Number(r.old_price), rating:Number(r.rating), reviews:Number(r.reviews),
    badge:r.badge ? String(r.badge) : undefined, image:String(r.image_url), description:String(r.description) }
}
const querySchema = z.object({
  q:z.string().trim().max(120).optional(), category:z.string().trim().max(80).optional(),
  brand:z.string().trim().max(80).optional(), ids:z.string().trim().max(1000).optional(),
  page:z.coerce.number().int().min(1).max(1000).default(1),
  pageSize:z.coerce.number().int().min(1).max(50).default(50),
})
app.get('/', (_req,res)=>res.json({service:'product-service',health:'/health',catalogue:'/products'}))
app.get('/health',asyncHandler(async (_req,res)=>{
  await pool.query('SELECT 1')
  res.json({status:'ok',service:'product-service',database:'connected',timestamp:new Date().toISOString()})
}))
app.get('/products',asyncHandler(async (req,res)=>{
  const p=querySchema.safeParse(req.query)
  if(!p.success){res.status(400).json({error:'Invalid product query parameters.'});return}
  const {q,category,brand,ids,page,pageSize}=p.data
  const clauses=['is_active = TRUE']; const values:unknown[]=[]
  if(q){values.push('%'+q+'%','%'+q+'%','%'+q+'%');const n=values.length;clauses.push('(name ILIKE $'+(n-2)+' OR brand ILIKE $'+(n-1)+' OR category ILIKE $'+n+')')}
  if(category){values.push(category);clauses.push('category = $'+values.length)}
  if(brand){values.push(brand);clauses.push('brand = $'+values.length)}
  if(ids){
    const list=ids.split(',').map(x=>x.trim()).filter(Boolean).slice(0,50)
    if(!list.length){res.json({products:[],pagination:{page,pageSize,total:0,totalPages:0}});return}
    values.push(list);clauses.push('id = ANY($'+values.length+'::text[])')
  }
  const where=clauses.join(' AND ')
  const sort=typeof req.query.sort==='string'?req.query.sort:'featured'
  const sortMap:Record<string,string>={'featured':'created_at ASC','price-low':'price ASC','price-high':'price DESC','rating':'rating DESC','popular':'reviews DESC'}
  const count=await pool.query('SELECT COUNT(*)::int AS total FROM product_service.products WHERE '+where,values)
  const total=Number(count.rows[0].total), limit=values.length+1, offset=values.length+2
  const result=await pool.query(
    'SELECT id,name,category,brand,price,old_price,rating,reviews,badge,image_url,description FROM product_service.products WHERE '+where+
    ' ORDER BY '+(sortMap[sort]||sortMap.featured)+' LIMIT $'+limit+' OFFSET $'+offset,
    [...values,pageSize,(page-1)*pageSize])
  res.json({products:result.rows.map(mapProduct),pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}})
}))
app.get('/products/:id',asyncHandler(async(req,res)=>{
  const result=await pool.query('SELECT id,name,category,brand,price,old_price,rating,reviews,badge,image_url,description FROM product_service.products WHERE id=$1 AND is_active=TRUE',[String(req.params.id)])
  if(!result.rows[0]){res.status(404).json({error:'Product not found.'});return}
  res.json({product:mapProduct(result.rows[0])})
}))
app.use((_req,res)=>res.status(404).json({error:'Route not found.'}))
const errorHandler:ErrorRequestHandler=(error,_req,res,_next)=>{
  console.error('[product-service] request failed:',error)
  if(!res.headersSent)res.status(500).json({error:'Internal server error.'})
}
app.use(errorHandler)
async function start(){
  await pool.query('SELECT 1')
  await pool.query(
    'CREATE SCHEMA IF NOT EXISTS product_service; CREATE TABLE IF NOT EXISTS product_service.products ('+
    'id VARCHAR(40) PRIMARY KEY,name VARCHAR(160) NOT NULL,category VARCHAR(80) NOT NULL,brand VARCHAR(80) NOT NULL,'+
    'price NUMERIC(12,2) NOT NULL CHECK(price>=0),old_price NUMERIC(12,2) NOT NULL CHECK(old_price>=price),'+
    'rating NUMERIC(2,1) NOT NULL DEFAULT 0,reviews INTEGER NOT NULL DEFAULT 0,badge VARCHAR(40),image_url TEXT NOT NULL,'+
    'description TEXT NOT NULL,is_active BOOLEAN NOT NULL DEFAULT TRUE,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());'+
    'CREATE INDEX IF NOT EXISTS idx_products_category ON product_service.products(category);'+
    'CREATE INDEX IF NOT EXISTS idx_products_brand ON product_service.products(brand);')
  for(const row of seed)await pool.query(
    'INSERT INTO product_service.products(id,name,category,brand,price,old_price,rating,reviews,badge,image_url,description) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT(id) DO NOTHING',[...row])
  app.listen(port,'0.0.0.0',()=>console.log('[product-service] listening on port '+port))
}
start().catch(error=>{console.error('[product-service] failed to start:',error);process.exit(1)})
process.on('SIGTERM',()=>{void pool.end()})
process.on('SIGINT',()=>{void pool.end()})
