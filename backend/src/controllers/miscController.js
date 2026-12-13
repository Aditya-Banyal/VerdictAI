import mongoose from 'mongoose'
import Activity, { ACTIVITY_TYPES } from '../models/Activity.js'
import User from '../models/User.js'
import Document from '../models/Document.js'
import Message from '../models/Message.js'
import { asyncHandler, asString } from '../utils.js'

export const getHistory = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id }

  // ?type=question  or  ?type=upload,summary  (only known values are accepted)
  if (req.query.type !== undefined && typeof req.query.type !== 'string') {
    return res.status(400).json({ message: 'Invalid history type.' })
  }
  const raw = asString(req.query.type)
  if (raw) {
    const types = raw.split(',').map((t) => t.trim())
    if (!types.every((t) => ACTIVITY_TYPES.includes(t))) {
      return res.status(400).json({ message: 'Invalid history type.' })
    }
    filter.type = types.length === 1 ? types[0] : mongoose.trusted({ $in: types })
  }

  const activities = await Activity.find(filter).sort({ createdAt: -1 }).limit(100)
  res.json({ activities })
})

export const clearHistory = asyncHandler(async (req, res) => {
  await Activity.deleteMany({ user: req.user._id })
  res.json({ message: 'History cleared.' })
})

export const getSettings = (req, res) => res.json({ settings: req.user.settings })

export const updateSettings = asyncHandler(async (req, res) => {
  const allowed = ['emailNotifications', 'citationMode', 'autoSummarize', 'saveHistory']
  for (const key of allowed) {
    if (typeof req.body[key] === 'boolean') req.user.settings[key] = req.body[key]
  }
  await req.user.save()
  res.json({ settings: req.user.settings })
})

// ---- Dashboard numbers -----------------------------------------------------------------

const DAYS = 8
const STORAGE_LIMIT_BYTES = (Number(process.env.STORAGE_LIMIT_MB) || 1024) * 1024 * 1024

// last 8 days (oldest first) of a per-day total, zero-filled
async function dailySeries(Model, match, valueExpr) {
  const start = new Date()
  start.setUTCHours(0, 0, 0, 0)
  start.setUTCDate(start.getUTCDate() - (DAYS - 1))

  const rows = await Model.aggregate([
    { $match: { ...match, createdAt: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        total: { $sum: valueExpr },
      },
    },
  ])
  const byDay = Object.fromEntries(rows.map((r) => [r._id, r.total]))
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(start)
    d.setUTCDate(start.getUTCDate() + i)
    return byDay[d.toISOString().slice(0, 10)] || 0
  })
}

export const getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id

  const [documents, questions, citationAgg, storageAgg, recentDocuments, recentActivity, docSeries, qSeries, cSeries] =
    await Promise.all([
      Document.countDocuments({ user: userId }),
      Message.countDocuments({ user: userId, role: 'user' }),
      Message.aggregate([
        { $match: { user: userId, role: 'ai' } },
        { $group: { _id: null, total: { $sum: { $size: { $ifNull: ['$citations', []] } } } } },
      ]),
      Document.aggregate([{ $match: { user: userId } }, { $group: { _id: null, bytes: { $sum: '$size' } } }]),
      Document.find({ user: userId }).sort({ createdAt: -1 }).limit(4),
      Activity.find({ user: userId }).sort({ createdAt: -1 }).limit(3),
      dailySeries(Document, { user: userId }, 1),
      dailySeries(Message, { user: userId, role: 'user' }, 1),
      dailySeries(Message, { user: userId, role: 'ai' }, { $size: { $ifNull: ['$citations', []] } }),
    ])

  res.json({
    stats: {
      documents,
      questions,
      citations: citationAgg[0]?.total || 0,
      storageBytes: storageAgg[0]?.bytes || 0,
      storageLimitBytes: STORAGE_LIMIT_BYTES,
    },
    series: { documents: docSeries, questions: qSeries, citations: cSeries },
    recentDocuments,
    recentActivity,
  })
})

// ---- Admin only ------------------------------------------------------------------------
export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(500)
  const counts = await Document.aggregate([{ $group: { _id: '$user', documents: { $sum: 1 } } }])
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.documents]))
  res.json({
    users: users.map((u) => ({
      id: u._id, name: u.name, email: u.email, role: u.role, documents: map[String(u._id)] || 0,
    })),
  })
})
