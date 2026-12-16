import path from 'node:path'
import dotenv from 'dotenv'

// Load the shared backend .env when running this workspace locally.
// In containers, environment variables can be provided by the container runtime.
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') })

import bcrypt from 'bcryptjs'
import connectPgSimple from 'connect-pg-simple'
import express, { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express'
import rateLimit from 'express-rate-limit'
import session from 'express-session'
import helmet from 'helmet'
import morgan from 'morgan'
import { Pool, PoolClient } from 'pg'
import { z } from 'zod'

const app = express()
const port = Number(process.env.USER_SERVICE_PORT || process.env.PORT || 4001)
const isProduction = process.env.NODE_ENV === 'production'
const sessionSecret = process.env.SESSION_SECRET || ''

if (sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must contain at least 32 characters. Configure it in backend/.env.')
}

if (isProduction) {
  app.set('trust proxy', 1)
}

const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: Number(process.env.POSTGRES_PORT || 5432),
  database: process.env.POSTGRES_DB || 'sameedops',
  user: process.env.POSTGRES_USER || 'sameedops',
  password: process.env.POSTGRES_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})

const PgSessionStore = connectPgSimple(session)
const sessionStore = new PgSessionStore({
  pool,
  schemaName: 'user_service',
  tableName: 'user_sessions',
  createTableIfMissing: true,
})

app.disable('x-powered-by')
app.use(helmet())
app.use(express.json({ limit: '25kb' }))
app.use(morgan(isProduction ? 'combined' : 'dev'))
app.use(session({
  name: 'sameedops.sid',
  secret: sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  },
}))

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>

function asyncHandler(handler: AsyncHandler): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(handler(req, res, next)).catch(next)
  }
}

function publicUser(row: {
  id: string
  full_name: string
  email: string
  phone: string | null
  role: string
  created_at: Date
}) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    createdAt: row.created_at,
  }
}

const registrationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
  phone: z.string().trim().max(25).optional().or(z.literal('')),
})

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
})

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(25).nullable().optional(),
}).refine((value) => Object.values(value).some((item) => item !== undefined), {
  message: 'Provide at least one profile field to update.',
})

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(5).max(25),
  addressLine1: z.string().trim().min(3).max(150),
  addressLine2: z.string().trim().max(150).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(20),
  country: z.string().trim().min(2).max(80),
  isDefault: z.boolean().optional(),
})

const addressUpdateSchema = addressSchema
  .omit({ isDefault: true })
  .partial()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'Provide at least one address field to update.',
  })

function addressResponse(row: Record<string, any>) {
  return {
    id: row.id,
    label: row.label,
    fullName: row.full_name,
    phone: row.phone,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    country: row.country,
    isDefault: row.is_default,
    createdAt: row.created_at,
  }
}

const requireLogin: RequestHandler = (req, res, next) => {
  if (!req.session.userId) {
    res.status(401).json({ error: 'Please log in to continue.' })
    return
  }
  next()
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
})

app.get('/health', asyncHandler(async (_req, res) => {
  await pool.query('SELECT 1')
  res.status(200).json({
    status: 'ok',
    service: 'user-service',
    database: 'connected',
    timestamp: new Date().toISOString(),
  })
}))

app.post('/users/register', asyncHandler(async (req, res) => {
  const parsed = registrationSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details.', details: parsed.error.flatten().fieldErrors })
    return
  }

  const { fullName, email, password, phone } = parsed.data
  if (Buffer.byteLength(password, 'utf8') > 72) {
    res.status(400).json({ error: 'Password must be no longer than 72 UTF-8 bytes.' })
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)

  try {
    const result = await pool.query(
      `INSERT INTO user_service.users (full_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, phone, role, created_at`,
      [fullName, email.toLowerCase(), phone || null, passwordHash],
    )

    req.session.userId = result.rows[0].id
    await new Promise<void>((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve())
    })

    res.status(201).json({
      message: 'Account created successfully.',
      user: publicUser(result.rows[0]),
    })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      res.status(409).json({ error: 'An account with this email already exists.' })
      return
    }
    throw error
  }
}))

app.post('/users/login', loginLimiter, asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email and password.' })
    return
  }

  const result = await pool.query(
    `SELECT id, full_name, email, phone, role, created_at, password_hash
     FROM user_service.users WHERE email = $1`,
    [parsed.data.email.toLowerCase()],
  )
  const user = result.rows[0]

  if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    res.status(401).json({ error: 'Email or password is incorrect.' })
    return
  }

  req.session.regenerate((error) => {
    if (error) {
      res.status(500).json({ error: 'Could not start a login session.' })
      return
    }

    req.session.userId = user.id
    req.session.save((saveError) => {
      if (saveError) {
        res.status(500).json({ error: 'Could not save the login session.' })
        return
      }

      const { password_hash: _passwordHash, ...safeUser } = user
      res.status(200).json({
        message: 'Login successful.',
        user: publicUser(safeUser),
      })
    })
  })
}))

app.post('/users/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      res.status(500).json({ error: 'Could not log out.' })
      return
    }
    res.clearCookie('sameedops.sid', {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
    })
    res.status(200).json({ message: 'Logged out successfully.' })
  })
})

app.get('/users/me', requireLogin, asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT id, full_name, email, phone, role, created_at FROM user_service.users WHERE id = $1',
    [req.session.userId],
  )

  if (!result.rows[0]) {
    res.status(401).json({ error: 'Your account could not be found. Please log in again.' })
    return
  }

  res.json({ user: publicUser(result.rows[0]) })
}))

app.patch('/users/me', requireLogin, asyncHandler(async (req, res) => {
  const parsed = profileSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details.', details: parsed.error.flatten().fieldErrors })
    return
  }

  const { fullName, phone } = parsed.data
  const result = await pool.query(
    `UPDATE user_service.users
     SET full_name = COALESCE($2, full_name),
         phone = CASE WHEN $3::boolean THEN $4 ELSE phone END,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, full_name, email, phone, role, created_at`,
    [req.session.userId, fullName ?? null, phone !== undefined, phone ?? null],
  )

  if (!result.rows[0]) {
    res.status(404).json({ error: 'Customer account not found.' })
    return
  }

  res.json({ message: 'Profile updated.', user: publicUser(result.rows[0]) })
}))

app.get('/users/addresses', requireLogin, asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT id, label, full_name, phone, address_line1, address_line2,
            city, state, postal_code, country, is_default, created_at
     FROM user_service.addresses
     WHERE user_id = $1
     ORDER BY is_default DESC, created_at DESC`,
    [req.session.userId],
  )
  res.json({ addresses: result.rows.map(addressResponse) })
}))

app.post('/users/addresses', requireLogin, asyncHandler(async (req, res) => {
  const parsed = addressSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid address details.', details: parsed.error.flatten().fieldErrors })
    return
  }

  const address = parsed.data
  const client: PoolClient = await pool.connect()
  try {
    await client.query('BEGIN')
    const countResult = await client.query(
      'SELECT COUNT(*)::int AS count FROM user_service.addresses WHERE user_id = $1',
      [req.session.userId],
    )
    const makeDefault = Boolean(address.isDefault) || countResult.rows[0].count === 0

    if (makeDefault) {
      await client.query(
        'UPDATE user_service.addresses SET is_default = FALSE WHERE user_id = $1',
        [req.session.userId],
      )
    }

    const result = await client.query(
      `INSERT INTO user_service.addresses
       (user_id, label, full_name, phone, address_line1, address_line2, city, state, postal_code, country, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, label, full_name, phone, address_line1, address_line2, city, state,
                 postal_code, country, is_default, created_at`,
      [
        req.session.userId, address.label, address.fullName, address.phone,
        address.addressLine1, address.addressLine2 || null, address.city,
        address.state, address.postalCode, address.country, makeDefault,
      ],
    )

    await client.query('COMMIT')
    res.status(201).json({ message: 'Address saved.', address: addressResponse(result.rows[0]) })
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

app.put('/users/addresses/:id', requireLogin, asyncHandler(async (req, res) => {
  const idParsed = z.string().uuid().safeParse(req.params.id)
  const parsed = addressUpdateSchema.safeParse(req.body)
  if (!idParsed.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid address ID or address details.' })
    return
  }

  const columnMap: Record<string, string> = {
    label: 'label',
    fullName: 'full_name',
    phone: 'phone',
    addressLine1: 'address_line1',
    addressLine2: 'address_line2',
    city: 'city',
    state: 'state',
    postalCode: 'postal_code',
    country: 'country',
  }
  const entries = Object.entries(parsed.data).filter(([key, value]) => columnMap[key] && value !== undefined)
  const values: unknown[] = entries.map(([, value]) => value)
  const assignments = entries.map(([key], index) => `${columnMap[key]} = $${index + 1}`)
  values.push(idParsed.data, req.session.userId)

  const result = await pool.query(
    `UPDATE user_service.addresses
     SET ${assignments.join(', ')}
     WHERE id = $${values.length - 1} AND user_id = $${values.length}
     RETURNING id, label, full_name, phone, address_line1, address_line2, city, state,
               postal_code, country, is_default, created_at`,
    values,
  )

  if (!result.rows[0]) {
    res.status(404).json({ error: 'Address not found.' })
    return
  }

  res.json({ message: 'Address updated.', address: addressResponse(result.rows[0]) })
}))

app.patch('/users/addresses/:id/default', requireLogin, asyncHandler(async (req, res) => {
  const idParsed = z.string().uuid().safeParse(req.params.id)
  if (!idParsed.success) {
    res.status(400).json({ error: 'Invalid address ID.' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query(
      'SELECT id FROM user_service.addresses WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [idParsed.data, req.session.userId],
    )

    if (!found.rows[0]) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Address not found.' })
      return
    }

    await client.query(
      'UPDATE user_service.addresses SET is_default = FALSE WHERE user_id = $1',
      [req.session.userId],
    )
    const result = await client.query(
      `UPDATE user_service.addresses SET is_default = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING id, label, full_name, phone, address_line1, address_line2, city, state,
                 postal_code, country, is_default, created_at`,
      [idParsed.data, req.session.userId],
    )
    await client.query('COMMIT')
    res.json({ message: 'Default address updated.', address: addressResponse(result.rows[0]) })
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

app.delete('/users/addresses/:id', requireLogin, asyncHandler(async (req, res) => {
  const idParsed = z.string().uuid().safeParse(req.params.id)
  if (!idParsed.success) {
    res.status(400).json({ error: 'Invalid address ID.' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const removed = await client.query(
      'DELETE FROM user_service.addresses WHERE id = $1 AND user_id = $2 RETURNING is_default',
      [idParsed.data, req.session.userId],
    )

    if (!removed.rows[0]) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Address not found.' })
      return
    }

    if (removed.rows[0].is_default) {
      const nextAddress = await client.query(
        `SELECT id FROM user_service.addresses
         WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [req.session.userId],
      )
      if (nextAddress.rows[0]) {
        await client.query(
          'UPDATE user_service.addresses SET is_default = TRUE WHERE id = $1',
          [nextAddress.rows[0].id],
        )
      }
    }

    await client.query('COMMIT')
    res.json({ message: 'Address deleted.' })
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found.' })
})

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error('[user-service] request failed:', error)
  if (res.headersSent) return
  res.status(500).json({ error: 'Internal server error.' })
}
app.use(errorHandler)

async function start() {
  await pool.query('SELECT 1')
  await pool.query(`
    CREATE SCHEMA IF NOT EXISTS user_service;

    CREATE TABLE IF NOT EXISTS user_service.users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name VARCHAR(100) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      phone VARCHAR(25),
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role = 'customer'),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS user_service.addresses (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES user_service.users(id) ON DELETE CASCADE,
      label VARCHAR(40) NOT NULL,
      full_name VARCHAR(100) NOT NULL,
      phone VARCHAR(25) NOT NULL,
      address_line1 VARCHAR(150) NOT NULL,
      address_line2 VARCHAR(150),
      city VARCHAR(80) NOT NULL,
      state VARCHAR(80) NOT NULL,
      postal_code VARCHAR(20) NOT NULL,
      country VARCHAR(80) NOT NULL,
      is_default BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_user_addresses_user_id
      ON user_service.addresses(user_id);
  `)

  app.listen(port, () => {
    console.log(`[user-service] listening on http://localhost:${port}`)
    console.log('[user-service] PostgreSQL schema user_service is ready')
  })
}

start().catch((error) => {
  console.error('[user-service] failed to start:', error)
  process.exit(1)
})

process.on('SIGTERM', () => {
  void pool.end()
})
process.on('SIGINT', () => {
  void pool.end()
})
