// Backend Express server connecting to Neon Postgres.
// --------------------------------------------------
// Requirements:
//  - A .env file in the backend directory (or project root) with:
//      DATABASE_URL=postgres://USER:PASSWORD@YOUR_NEON_HOST/YOUR_DB?sslmode=require
//    Neon connection strings include sslmode=require so pg negotiates TLS.
//  - Run: npm install (ensure dependencies: express, cors, pg, dotenv)
//  - Start: npx ts-node backend/server.ts   (or add a script)
//
// NOTE: Do NOT import this file from client-side code. It runs in Node only.

import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { Pool } from 'pg'
import * as bcrypt from 'bcrypt'
import * as jwt from 'jsonwebtoken'

// Create a connection pool to Neon.
// If DATABASE_URL missing we throw early to make misconfiguration obvious.
const { DATABASE_URL, PORT = '5000', JWT_SECRET, MIN_PASSWORD_LENGTH: MIN_PW_LEN_ENV } = process.env
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Add it to backend/.env or project root .env')
}
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set. Add it to backend/.env or project root .env')
}
// Configurable password policy (default 8)
const MIN_PASSWORD_LENGTH = Math.max(1, Number(MIN_PW_LEN_ENV) || 8)

// With Neon you can use a simple Pool. Connection string includes sslmode=require so no extra ssl config needed.
const pool = new Pool({ connectionString: DATABASE_URL })

// Basic Express app setup.
const app = express()
app.use(cors())
app.use(express.json())

// Utility: run a single query with automatic error handling.
// Generic query helper. Use <T> to map row types; defaults to Record<string, unknown>.
async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const client = await pool.connect()
  try {
    const result = await client.query(sql, params)
    return result.rows as T[]
  } finally {
    client.release()
  }
}

// Health check endpoint — confirms DB connectivity.
app.get('/api/health', async (_req: express.Request, res: express.Response) => {
  try {
    // Simple lightweight query (no table dependency): version()
    const rows = await query<{ version: string }>('SELECT version() as version')
    res.json({ status: 'ok', postgresVersion: rows[0].version })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ status: 'error', message })
  }
})

// Example schema assumption:
// CREATE TABLE IF NOT EXISTS users (
//   id SERIAL PRIMARY KEY,
//   username VARCHAR(50) NOT NULL UNIQUE,
//   password VARCHAR(255) NOT NULL,
//   full_name VARCHAR(100) NOT NULL,
//   email VARCHAR(100) NOT NULL UNIQUE
// );

// Helper: strip sensitive fields from user rows
function presentUser(row: Record<string, unknown>) {
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    email: row.email,
  }
}

// List users (omit password hash for security) — protected, requires auth token
app.get('/api/users', authMiddleware, async (_req: express.Request, res: express.Response) => {
  try {
    const rows = await query('SELECT id, username, full_name, email FROM users ORDER BY username')
    res.json(rows)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: message })
  }
})

// Registration endpoint — creates user with hashed password
app.post('/api/auth/register', async (req: express.Request, res: express.Response) => {
  const { username, email, fullName, password } = (req.body ?? {}) as Record<
    string,
    string | undefined
  >
  if (!username) return res.status(400).json({ error: 'username required' })
  if (!email) return res.status(400).json({ error: 'email required' })
  if (!fullName) return res.status(400).json({ error: 'full name required' })
  if (!password || password.length < MIN_PASSWORD_LENGTH)
    return res
      .status(400)
      .json({ error: `password must be at least ${MIN_PASSWORD_LENGTH} characters` })
  try {
    const saltRounds = 10
    const hash = await bcrypt.hash(password, saltRounds)
    const rows = await query(
      'INSERT INTO users (username, email, full_name, password) VALUES ($1,$2,$3,$4) RETURNING id, username, full_name, email',
      [username, email, fullName, hash],
    )
    res.status(201).json(presentUser(rows[0] as Record<string, unknown>))
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err) {
      const pgCode = (err as { code?: string }).code
      if (pgCode === '23505') {
        return res.status(409).json({ error: 'username already exists' })
      }
    }
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: message })
  }
})

// Login endpoint — verifies password and returns JWT
app.post('/api/auth/login', async (req: express.Request, res: express.Response) => {
  const { username, password } = (req.body ?? {}) as Record<string, string | undefined>
  if (!username || !password)
    return res.status(400).json({ error: 'username and password required' })
  try {
    const rows = await query(
      'SELECT id, username, full_name, email, password FROM users WHERE username = $1',
      [username],
    )
    if (!rows.length) return res.status(401).json({ error: 'invalid credentials' })
    const user = rows[0] as Record<string, unknown>
    let storedHash = user.password as string | undefined
    if (!storedHash) return res.status(401).json({ error: 'invalid credentials' })

    // Legacy plaintext support: if password column is NOT a bcrypt hash (doesn't start with "$2")
    // we treat it as plaintext, verify equality, then upgrade by hashing & storing the new hash.
    if (!storedHash.startsWith('$2')) {
      if (password === storedHash) {
        try {
          storedHash = await bcrypt.hash(password, 10)
          await query('UPDATE users SET password = $1 WHERE id = $2', [storedHash, user.id])
          user.password = storedHash
        } catch (upgradeErr) {
          // If upgrade fails, still allow login this time (avoid locking user out) but log error server-side.
          console.error('Failed to upgrade legacy password for user', user.username, upgradeErr)
        }
      } else {
        return res.status(401).json({ error: 'invalid credentials' })
      }
    }

    const ok = await bcrypt.compare(password, storedHash)
    if (!ok) return res.status(401).json({ error: 'invalid credentials' })
    const token = jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET as string, {
      expiresIn: '1h',
    })
    res.json({ token, user: presentUser(user) })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: message })
  }
})

// Update user endpoint
app.put('/api/users/:id', authMiddleware, async (req: express.Request, res: express.Response) => {
  const { id } = req.params
  const { fullName, email, password } = (req.body ?? {}) as Record<string, string | undefined>

  // Validation
  if (!fullName && !email && !password) {
    return res
      .status(400)
      .json({ error: 'At least one field (fullName, email, password) must be provided' })
  }
  if (fullName !== undefined && fullName.trim() === '') {
    return res.status(400).json({ error: 'Full name cannot be empty' })
  }
  if (fullName !== undefined && fullName.length > 100) {
    return res.status(400).json({ error: 'Full name cannot exceed 100 characters' })
  }
  if (email !== undefined && email.trim() === '') {
    return res.status(400).json({ error: 'Email cannot be empty' })
  }
  if (password !== undefined && password.length < MIN_PASSWORD_LENGTH) {
    return res
      .status(400)
      .json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` })
  }

  try {
    // Build dynamic UPDATE query based on provided fields
    const updates: string[] = []
    const values: unknown[] = []
    let paramIndex = 1

    if (fullName !== undefined) {
      updates.push(`full_name = $${paramIndex++}`)
      values.push(fullName)
    }
    if (email !== undefined) {
      updates.push(`email = $${paramIndex++}`)
      values.push(email)
    }
    if (password !== undefined) {
      const saltRounds = 10
      const hash = await bcrypt.hash(password, saltRounds)
      updates.push(`password = $${paramIndex++}`)
      values.push(hash)
    }

    values.push(id) // id is the last parameter
    const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, username, full_name, email`

    const rows = await query(sql, values)
    if (!rows.length) return res.status(404).json({ error: 'User not found' })

    res.json(presentUser(rows[0] as Record<string, unknown>))
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err) {
      const pgCode = (err as { code?: string }).code
      if (pgCode === '23505') {
        return res.status(409).json({ error: 'Email already exists' })
      }
    }
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: message })
  }
})

// Simple delete endpoint
app.delete(
  '/api/users/:id',
  authMiddleware,
  async (req: express.Request, res: express.Response) => {
    const { id } = req.params
    try {
      const rows = await query('DELETE FROM users WHERE id = $1 RETURNING id', [id])
      if (!rows.length) return res.status(404).json({ error: 'not found' })
      res.json({ deleted: (rows[0] as Record<string, unknown>).id })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      res.status(500).json({ error: message })
    }
  },
)

// --------------------------------------------------
// Expense endpoints (assumes an "expenses" table):
// CREATE TABLE IF NOT EXISTS expenses (
//   id SERIAL PRIMARY KEY,
//   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
//   expense_type VARCHAR(100) NOT NULL,
//   amount NUMERIC(12,2) NOT NULL,
//   description VARCHAR(280),
//   month INTEGER NOT NULL,
//   day INTEGER NOT NULL,
//   year INTEGER NOT NULL
// );

// List expenses (optionally filtered by userId, year, month)
app.get('/api/expenses', async (req: express.Request, res: express.Response) => {
  const { userId, year, month } = req.query as Record<string, string | undefined>
  const params: unknown[] = []
  const where: string[] = []
  if (userId) {
    where.push(`user_id = $${params.length + 1}`)
    params.push(userId)
  }
  if (year) {
    where.push(`year = $${params.length + 1}`)
    params.push(Number(year))
  }
  if (month) {
    where.push(`month = $${params.length + 1}`)
    params.push(Number(month))
  }
  const sql = `SELECT id, user_id, expense_type, amount, description, month, day, year FROM expenses ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY year DESC, month DESC, day DESC, id DESC`
  try {
    const rows = await query(sql, params)
    res.json(rows)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: message })
  }
})

// Create expense
app.post('/api/expenses', authMiddleware, async (req: express.Request, res: express.Response) => {
  const { userId, expense_type, amount, description, month, day, year } = req.body || {}
  if (!userId) return res.status(400).json({ error: 'userId required' })
  if (!expense_type || typeof expense_type !== 'string')
    return res.status(400).json({ error: 'expense_type required' })
  if (amount == null) return res.status(400).json({ error: 'amount required' })
  if (month == null || day == null || year == null)
    return res.status(400).json({ error: 'month, day, and year required' })

  const amt = Number(amount)
  if (!Number.isFinite(amt) || amt <= 0)
    return res.status(400).json({ error: 'amount must be positive number' })

  const m = Number(month),
    d = Number(day),
    y = Number(year)
  if (!Number.isInteger(m) || m < 1 || m > 12)
    return res.status(400).json({ error: 'month must be 1-12' })
  if (!Number.isInteger(d) || d < 1 || d > 31)
    return res.status(400).json({ error: 'day must be 1-31' })
  if (!Number.isInteger(y) || y < 1900 || y > 2100)
    return res.status(400).json({ error: 'year must be 1900-2100' })

  try {
    const rows = await query(
      'INSERT INTO expenses (user_id, expense_type, amount, description, month, day, year) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, user_id, expense_type, amount, description, month, day, year',
      [userId, expense_type, amt, description ?? null, m, d, y],
    )
    res.status(201).json(rows[0])
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: message })
  }
})

// Update expense
app.put(
  '/api/expenses/:id',
  authMiddleware,
  async (req: express.Request, res: express.Response) => {
    const { id } = req.params
    const { expense_type, amount, description, month, day, year } = req.body || {}

    if (!expense_type || typeof expense_type !== 'string')
      return res.status(400).json({ error: 'expense_type required' })
    if (amount == null) return res.status(400).json({ error: 'amount required' })
    if (month == null || day == null || year == null)
      return res.status(400).json({ error: 'month, day, and year required' })

    const amt = Number(amount)
    if (!Number.isFinite(amt) || amt <= 0)
      return res.status(400).json({ error: 'amount must be positive number' })

    const m = Number(month),
      d = Number(day),
      y = Number(year)
    if (!Number.isInteger(m) || m < 1 || m > 12)
      return res.status(400).json({ error: 'month must be 1-12' })
    if (!Number.isInteger(d) || d < 1 || d > 31)
      return res.status(400).json({ error: 'day must be 1-31' })
    if (!Number.isInteger(y) || y < 1900 || y > 2100)
      return res.status(400).json({ error: 'year must be 1900-2100' })

    try {
      const rows = await query(
        'UPDATE expenses SET expense_type = $1, amount = $2, description = $3, month = $4, day = $5, year = $6 WHERE id = $7 RETURNING id, user_id, expense_type, amount, description, month, day, year',
        [expense_type, amt, description ?? null, m, d, y, id],
      )
      if (!rows.length) return res.status(404).json({ error: 'expense not found' })
      res.json(rows[0])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      res.status(500).json({ error: message })
    }
  },
)

// Delete expense
app.delete(
  '/api/expenses/:id',
  authMiddleware,
  async (req: express.Request, res: express.Response) => {
    const { id } = req.params
    try {
      const rows = await query('DELETE FROM expenses WHERE id = $1 RETURNING id', [id])
      if (!rows.length) return res.status(404).json({ error: 'not found' })
      res.json({ deleted: (rows[0] as Record<string, unknown>).id })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      res.status(500).json({ error: message })
    }
  },
)

// Summary by expense_type (income vs expenses) for a user & optional year/month
app.get(
  '/api/expenses/summary',
  authMiddleware,
  async (req: express.Request, res: express.Response) => {
    const { userId, year, month } = req.query as Record<string, string | undefined>
    if (!userId) return res.status(400).json({ error: 'userId required' })
    const params: unknown[] = [userId]
    const filters: string[] = ['user_id = $1']
    if (year) {
      params.push(Number(year))
      filters.push(`year = $${params.length}`)
    }
    if (month) {
      params.push(Number(month))
      filters.push(`month = $${params.length}`)
    }
    const sql = `SELECT expense_type, SUM(amount) AS total FROM expenses WHERE ${filters.join(' AND ')} GROUP BY expense_type ORDER BY expense_type`
    try {
      const rows = await query(sql, params)
      res.json(rows)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      res.status(500).json({ error: message })
    }
  },
)

// Graceful shutdown
function shutdown() {
  console.log('Shutting down server...')
  pool.end().then(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

// Start server with simple port-fallback (tries next ports if in use)
function tryListen(port: number, attemptsLeft = 5) {
  app
    .listen(port, () => {
      console.log(`Backend listening on http://localhost:${port}`)
    })
    .on('error', (err: unknown) => {
      const code = (err as { code?: string }).code
      if (code === 'EADDRINUSE' && attemptsLeft > 0) {
        const next = port + 1
        console.warn(`Port ${port} in use, trying ${next}...`)
        tryListen(next, attemptsLeft - 1)
      } else {
        console.error('Failed to start server:', err)
        process.exit(1)
      }
    })
}

tryListen(Number(PORT))

// -------------------- Auth Middleware --------------------
function authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'missing bearer token' })
  }
  const token = header.slice('Bearer '.length)
  try {
    jwt.verify(token, JWT_SECRET as string)
    next()
  } catch {
    return res.status(401).json({ error: 'invalid or expired token' })
  }
}
