import path from 'node:path'
import dotenv from 'dotenv'
dotenv.config({path:path.resolve(process.cwd(),'../../.env')})
import express,{ErrorRequestHandler,NextFunction,Request,RequestHandler,Response} from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import {Pool} from 'pg'
import {z} from 'zod'
const app=express(),port=Number(process.env.NOTIFICATION_SERVICE_PORT||process.env.PORT||4006)
const serviceToken=process.env.SERVICE_AUTH_TOKEN||(process.env.NODE_ENV==='production'?'':'local-development-service-token-change-before-deployment')
const userUrl=process.env.USER_SERVICE_URL||'http://localhost:4001'
const pool=new Pool({host:process.env.POSTGRES_HOST||'localhost',port:Number(process.env.POSTGRES_PORT||5432),database:process.env.POSTGRES_DB||'sameedops',user:process.env.POSTGRES_USER||'sameedops',password:process.env.POSTGRES_PASSWORD,max:8,connectionTimeoutMillis:5000})
app.disable('x-powered-by');app.use(helmet());app.use(express.json({limit:'25kb'}));app.use(morgan(process.env.NODE_ENV==='production'?'combined':'dev'))
type AsyncHandler=(req:Request,res:Response,next:NextFunction)=>Promise<unknown>
function asyncHandler(h:AsyncHandler):RequestHandler{return(req,res,next)=>{void Promise.resolve(h(req,res,next)).catch(next)}}
const internalOnly:RequestHandler=(req,res,next)=>{if(!serviceToken||req.header('x-service-token')!==serviceToken){res.status(403).json({error:'Internal service access required.'});return}next()}
async function currentUser(req:Request):Promise<string|null>{
  const cookie=req.header('cookie');if(!cookie)return null
  try{const r=await fetch(userUrl+'/users/me',{headers:{cookie}});if(!r.ok)return null;const d=await r.json() as {user?:{id:string}};return d.user?.id||null}catch{return null}
}
const inputSchema=z.object({userId:z.string().uuid(),type:z.string().trim().min(2).max(40),title:z.string().trim().min(2).max(120),body:z.string().trim().min(2).max(500),referenceId:z.string().trim().max(100).optional()})
app.get('/',(_req,res)=>res.json({service:'notification-service',health:'/health',delivery:'in-app'}))
app.get('/health',asyncHandler(async(_req,res)=>{await pool.query('SELECT 1');res.json({status:'ok',service:'notification-service',database:'connected',timestamp:new Date().toISOString()})}))
app.get('/notifications',asyncHandler(async(req,res)=>{
  const userId=await currentUser(req);if(!userId){res.status(401).json({error:'Please log in to view notifications.'});return}
  const r=await pool.query('SELECT id,type,title,body,reference_id AS "referenceId",read_at AS "readAt",created_at AS "createdAt" FROM notification_service.notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50',[userId])
  res.json({notifications:r.rows})
}))
app.post('/notifications',internalOnly,asyncHandler(async(req,res)=>{
  const p=inputSchema.safeParse(req.body);if(!p.success){res.status(400).json({error:'Invalid notification event.'});return}
  const x=p.data
  const r=await pool.query('INSERT INTO notification_service.notifications(user_id,type,title,body,reference_id) VALUES($1,$2,$3,$4,$5) RETURNING id,type,title,body,reference_id AS "referenceId",read_at AS "readAt",created_at AS "createdAt"',[x.userId,x.type,x.title,x.body,x.referenceId||null])
  res.status(201).json({notification:r.rows[0]})
}))
app.patch('/notifications/:id/read',asyncHandler(async(req,res)=>{
  const userId=await currentUser(req);if(!userId){res.status(401).json({error:'Please log in to update notifications.'});return}
  const r=await pool.query('UPDATE notification_service.notifications SET read_at=COALESCE(read_at,NOW()) WHERE id=$1 AND user_id=$2 RETURNING id',[String(req.params.id),userId])
  if(!r.rows[0]){res.status(404).json({error:'Notification not found.'});return}res.json({message:'Notification marked as read.'})
}))
app.use((_req,res)=>res.status(404).json({error:'Route not found.'}))
const errorHandler:ErrorRequestHandler=(e,_req,res,_next)=>{console.error('[notification-service] request failed:',e);if(!res.headersSent)res.status(500).json({error:'Internal server error.'})};app.use(errorHandler)
async function start(){
  await pool.query('SELECT 1')
  await pool.query("CREATE SCHEMA IF NOT EXISTS notification_service;CREATE TABLE IF NOT EXISTS notification_service.notifications(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),user_id UUID NOT NULL,type VARCHAR(40) NOT NULL,title VARCHAR(120) NOT NULL,body VARCHAR(500) NOT NULL,reference_id VARCHAR(100),read_at TIMESTAMPTZ,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notification_service.notifications(user_id,created_at DESC);")
  app.listen(port,'0.0.0.0',()=>console.log('[notification-service] listening on port '+port))
}
start().catch(e=>{console.error('[notification-service] failed to start:',e);process.exit(1)})
process.on('SIGTERM',()=>{void pool.end()});process.on('SIGINT',()=>{void pool.end()})
