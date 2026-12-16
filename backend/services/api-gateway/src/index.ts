import path from 'node:path'
import dotenv from 'dotenv'

// Workspace commands run from this service directory; the shared local env file is two levels up.
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') })

import cors from 'cors'
import express, { Request, Response } from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import morgan from 'morgan'
import { createProxyMiddleware } from 'http-proxy-middleware'

const app = express()

const port = Number(process.env.GATEWAY_PORT || process.env.PORT || 4000)
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173'

if (process.env.NODE_ENV === 'production') {
  // The Gateway sits behind the cluster Ingress; trust its forwarded HTTPS and client headers.
  app.set('trust proxy', 1)
}

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: corsOrigin.split(',').map((value) => value.trim()), credentials: true }))
app.use(rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
  limit: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 120),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again shortly.' },
}))
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))

app.get('/', (_req: Request, res: Response) => {
  res.json({
    service: 'sameedops-api-gateway',
    message: 'SameedOps API Gateway is running.',
    health: '/health',
    routes: [
      '/api/users',
      '/api/products',
      '/api/orders',
      '/api/payments',
      '/api/inventory',
      '/api/notifications',
    ],
  })
})

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
  })
})

type ServiceRoute = {
  prefix: string
  target: string
  rewritePrefix: string
}

const serviceRoutes: ServiceRoute[] = [
  {
    prefix: '/api/users',
    target: process.env.USER_SERVICE_URL || 'http://localhost:4001',
    rewritePrefix: '/users',
  },
  {
    prefix: '/api/products',
    target: process.env.PRODUCT_SERVICE_URL || 'http://localhost:4002',
    rewritePrefix: '/products',
  },
  {
    prefix: '/api/orders',
    target: process.env.ORDER_SERVICE_URL || 'http://localhost:4003',
    rewritePrefix: '/orders',
  },
  {
    prefix: '/api/payments',
    target: process.env.PAYMENT_SERVICE_URL || 'http://localhost:4004',
    rewritePrefix: '/payments',
  },
  {
    prefix: '/api/inventory',
    target: process.env.INVENTORY_SERVICE_URL || 'http://localhost:4005',
    rewritePrefix: '/inventory',
  },
  {
    prefix: '/api/notifications',
    target: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4006',
    rewritePrefix: '/notifications',
  },
]

for (const route of serviceRoutes) {
  app.use(
    route.prefix,
    createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      xfwd: true,
      pathRewrite: (_path, req) => {
        const originalUrl = (req as Request).originalUrl || req.url || ''
        return route.rewritePrefix + originalUrl.slice(route.prefix.length)
      },
      on: {
        error: (_error, _req, res) => {
          console.error(`[api-gateway] upstream error for ${route.prefix}`)
          if (!('writeHead' in res) || res.headersSent) return
          res.writeHead(503, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({
            error: 'Downstream service unavailable',
            service: route.prefix,
            message: 'The requested service is not running or cannot be reached.',
          }))
        },
      },
    }),
  )
}

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' })
})

app.listen(port, () => {
  console.log(`[api-gateway] listening on http://localhost:${port}`)
  console.log(`[api-gateway] allowed frontend origin: ${corsOrigin}`)
})
