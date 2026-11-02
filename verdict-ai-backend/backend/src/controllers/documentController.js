import fs from 'fs/promises'
import path from 'path'
import mongoose from 'mongoose'
import Document from '../models/Document.js'
import Message from '../models/Message.js'
import { fileTypeLabel, removeFile, UPLOAD_DIR } from '../middleware/upload.js'
import { asyncHandler, asString, logActivity } from '../utils.js'

const STORAGE_LIMIT_BYTES = (Number(process.env.STORAGE_LIMIT_MB) || 1024) * 1024 * 1024
const MAX_QUESTION_LENGTH = 2000

// Ownership check used by every :id route. Returns null if not found OR not yours.
const findOwned = (req) => Document.findOne({ _id: req.params.id, user: req.user._id })

export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded.' })

  try {
    const [usage] = await Document.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: null, bytes: { $sum: '$size' } } },
    ])
    if ((usage?.bytes || 0) + req.file.size > STORAGE_LIMIT_BYTES) {
      await removeFile(req.file)
      return res.status(413).json({ message: 'Storage limit reached. Delete some documents and try again.' })
    }

    const doc = await Document.create({
      user: req.user._id,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      type: fileTypeLabel(req.file.mimetype),
      size: req.file.size,
      status: 'Processing', // becomes 'Indexed' once your AI pipeline processes it
    })

    await logActivity(req.user, {
      type: 'upload',
      title: 'Document uploaded',
      documentName: doc.originalName,
      detail: `${doc.type} · ${(doc.size / 1024 / 1024).toFixed(2)} MB`,
    })

    res.status(201).json({ document: doc })
  } catch (err) {
    // don't leave an orphan file on disk when the database write fails
    await removeFile(req.file)
    throw err
  }
})

export const listDocuments = asyncHandler(async (req, res) => {
  const search = asString(req.query.search).slice(0, 100)
  const filter = { user: req.user._id }
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.originalName = mongoose.trusted({ $regex: escaped, $options: 'i' })
  }
  const documents = await Document.find(filter).sort({ createdAt: -1 }).limit(200)
  res.json({ documents })
})

export const getDocument = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)
  if (!doc) return res.status(404).json({ message: 'Document not found.' })
  res.json({ document: doc })
})

export const downloadDocument = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)
  if (!doc) return res.status(404).json({ message: 'Document not found.' })

  const file = path.join(UPLOAD_DIR, doc.storedName)
  res.sendFile(
    file,
    {
      headers: {
        'Content-Type': doc.mimeType,
        'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    },
    (err) => {
      // never forward sendFile errors: they contain absolute server paths
      if (err && !res.headersSent) res.status(404).json({ message: 'The file is missing on the server.' })
    }
  )
})

export const deleteDocument = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)
  if (!doc) return res.status(404).json({ message: 'Document not found.' })
  await fs.unlink(path.join(UPLOAD_DIR, doc.storedName)).catch(() => {})
  await Message.deleteMany({ document: doc._id })
  await doc.deleteOne()
  res.json({ message: 'Document deleted.' })
})

export const getMessages = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)
  if (!doc) return res.status(404).json({ message: 'Document not found.' })
  const messages = await Message.find({ document: doc._id }).sort({ createdAt: 1 })
  res.json({ messages })
})

export const clearMessages = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)
  if (!doc) return res.status(404).json({ message: 'Document not found.' })
  await Message.deleteMany({ document: doc._id, user: req.user._id })
  res.json({ message: 'Chat cleared.' })
})

export const askQuestion = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)
  if (!doc) return res.status(404).json({ message: 'Document not found.' })

  const question = asString(req.body.question)
  if (!question) return res.status(400).json({ message: 'Question is required.' })
  if (question.length > MAX_QUESTION_LENGTH) {
    return res.status(400).json({ message: `Question must be at most ${MAX_QUESTION_LENGTH} characters.` })
  }

  const userMessage = await Message.create({
    user: req.user._id, document: doc._id, role: 'user', content: question,
  })

  // TODO: replace with your real AI/RAG call (extract text -> retrieve chunks -> LLM).
  const answer = `AI answering is not connected yet. Your question about "${doc.originalName}" was saved.`

  const aiMessage = await Message.create({
    user: req.user._id, document: doc._id, role: 'ai', content: answer, citations: [],
  })

  await logActivity(req.user, {
    type: 'question', title: 'Question answered', documentName: doc.originalName, detail: question,
  })

  res.status(201).json({ messages: [userMessage, aiMessage] })
})
