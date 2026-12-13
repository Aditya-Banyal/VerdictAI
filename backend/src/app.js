import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth.js'
import documentRoutes from './routes/documents.js'
import historyRoutes from './routes/history.js'
import settingsRoutes from './routes/settings.js'
import statsRoutes from './routes/stats.js'
import adminRoutes from './routes/admin.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()

app.disable('x-powered-by')
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY)

// CORS: only the configured frontend origin(s). Requests without an Origin header
// (curl, server-to-server, the api-test script) are allowed; browsers always send one.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean)

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true)
      const err = new Error('Origin not allowed by CORS.')
      err.status = 403
      cb(err)
    },
    maxAge: 600,
  })
)

// Basic hardening headers for every API response. Responses are per-user, so never cache them.
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  })
  next()
})

app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

app.use('/api/auth', authRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/history', historyRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/stats', statsRoutes)
app.use('/api/admin', adminRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
