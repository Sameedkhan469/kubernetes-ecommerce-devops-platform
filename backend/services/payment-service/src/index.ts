import path from 'node:path'
import dotenv from 'dotenv'
dotenv.config({path:path.resolve(process.cwd(),'../../.env')})
import express,{ErrorRequestHandler,NextFunction,Request,RequestHandler,Response} from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import {Pool} from 'pg'
import {z} from 'zod'
const app=express(),port=Number(process.env.PAYMENT_SERVICE_PORT||process.env.PORT||4004)
const serviceToken=process.env.SERVICE_AUTH_TOKEN||(process.env.NODE_ENV==='production'?'':'local-development-service-token-change-before-deployment')
const pool=new Pool({host:process.env.POSTGRES_HOST||'localhost',port:Number(process.env.POSTGRES_PORT||5432),database:process.env.POSTGRES_DB||'sameedops',user:process.env.POSTGRES_USER||'sameedops',password:process.env.POSTGRES_PASSWORD,max:8,connectionTimeoutMillis:5000})
app.disable('x-powered-by');app.use(helmet());app.use(express.json({limit:'25kb'}));app.use(morgan(process.env.NODE_ENV==='production'?'combined':'dev'))
type AsyncHandler=(req:Request,res:Response,next:NextFunction)=>Promise<unknown>
function asyncHandler(h:AsyncHandler):RequestHandler{return(req,res,next)=>{void Promise.resolve(h(req,res,next)).catch(next)}}
const internalOnly:RequestHandler=(req,res,next)=>{if(!serviceToken||req.header('x-service-token')!==serviceToken){res.status(403).json({error:'Internal service access required.'});return}next()}
const paymentSchema=z.object({orderId:z.string().uuid(),userId:z.string().uuid(),amount:z.number().positive().max(10000000),method:z.enum(['Cash on Delivery','Demo online payment'])})
app.get('/',(_req,res)=>res.json({service:'payment-service',health:'/health',mode:'demo-only'}))
app.get('/health',asyncHandler(async(_req,res)=>{await pool.query('SELECT 1');res.json({status:'ok',service:'payment-service',database:'connected',paymentProcessing:false,timestamp:new Date().toISOString()})}))
app.post('/payments',internalOnly,asyncHandler(async(req,res)=>{
  const p=paymentSchema.safeParse(req.body);if(!p.success){res.status(400).json({error:'Invalid payment request.'});return}
  const x=p.data,status=x.method==='Cash on Delivery'?'pending':'not_processed'
  const r=await pool.query(
    'INSERT INTO payment_service.payment_attempts(order_id,user_id,amount,method,status,provider) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(order_id) DO UPDATE SET order_id=EXCLUDED.order_id RETURNING id,order_id AS "orderId",amount::float8 AS amount,method,status,provider,created_at AS "createdAt"',
    [x.orderId,x.userId,x.amount,x.method,status,'manual-demo'])
  res.status(201).json({message:'Payment attempt recorded. No provider was contacted.',payment:r.rows[0]})
}))
app.patch('/payments/:id/cancel',internalOnly,asyncHandler(async(req,res)=>{
  const r=await pool.query("UPDATE payment_service.payment_attempts SET status='cancelled',updated_at=NOW() WHERE id=$1 AND status IN ('pending','not_processed') RETURNING id",[String(req.params.id)])
  res.json({success:true,cancelled:Boolean(r.rows[0])})
}))
app.use((_req,res)=>res.status(404).json({error:'Route not found.'}))
const errorHandler:ErrorRequestHandler=(e,_req,res,_next)=>{console.error('[payment-service] request failed:',e);if(!res.headersSent)res.status(500).json({error:'Internal server error.'})};app.use(errorHandler)
async function start(){
  await pool.query('SELECT 1')
  await pool.query("CREATE SCHEMA IF NOT EXISTS payment_service;CREATE TABLE IF NOT EXISTS payment_service.payment_attempts(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),order_id UUID NOT NULL UNIQUE,user_id UUID NOT NULL,amount NUMERIC(12,2) NOT NULL CHECK(amount>0),method VARCHAR(40) NOT NULL,status VARCHAR(30) NOT NULL CHECK(status IN ('pending','not_processed','cancelled')),provider VARCHAR(40) NOT NULL DEFAULT 'manual-demo',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());CREATE INDEX IF NOT EXISTS idx_payment_attempts_user_id ON payment_service.payment_attempts(user_id);")
  app.listen(port,'0.0.0.0',()=>console.log('[payment-service] listening on port '+port))
}
start().catch(e=>{console.error('[payment-service] failed to start:',e);process.exit(1)})
process.on('SIGTERM',()=>{void pool.end()});process.on('SIGINT',()=>{void pool.end()})
