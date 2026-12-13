
import fs from 'fs/promises'
import path from 'path'
import mongoose from 'mongoose'

import Document from '../models/Document.js'
import Message from '../models/Message.js'

import {
  fileTypeLabel,
  removeFile,
  UPLOAD_DIR,
} from '../middleware/upload.js'

import { processDocx } from '../services/documentProcessor.js'
import { searchChunks } from '../services/vectorStore.js'
import { generateAnswer } from '../services/llmService.js'

import {
  asyncHandler,
  asString,
  logActivity,
} from '../utils.js'

const STORAGE_LIMIT_BYTES =
  (Number(process.env.STORAGE_LIMIT_MB) || 1024) * 1024 * 1024

const MAX_QUESTION_LENGTH = 2000

// Find a document belonging to the logged-in user.
const findOwned = (req) =>
  Document.findOne({
    _id: req.params.id,
    user: req.user._id,
  })

// Hide internal storage details and extracted legal text.
const publicDocument = (doc) => {
  const result = doc.toJSON()
  delete result.extractedText
  return result
}

// UPLOAD DOCUMENT
export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: 'No file uploaded.',
    })
  }

  let doc

  try {
    const [usage] = await Document.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: null, bytes: { $sum: '$size' } } },
    ])

    if ((usage?.bytes || 0) + req.file.size > STORAGE_LIMIT_BYTES) {
      await removeFile(req.file)

      return res.status(413).json({
        message: 'Storage limit reached. Delete some documents and try again.',
      })
    }

    doc = await Document.create({
      user: req.user._id,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      type: fileTypeLabel(req.file.mimetype),
      size: req.file.size,
      extractedText: '',
      status: 'Processing',
    })

    const isDocx =
      req.file.mimetype ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

    if (isDocx) {
      try {
        const result = await processDocx(
          req.file.filename,
          doc._id
        )

        doc.extractedText = result.extractedText

        doc.status =
          result.totalStored > 0
            ? 'Indexed'
            : 'Processing'

        await doc.save()

      } catch (error) {
        if (
          error.message ===
          'No readable text found in DOCX document.'
        ) {
          doc.status = 'Processing'
          await doc.save()
        } else {
          doc.status = 'Failed'
          await doc.save()

          console.error(
            'DOCX processing failed:',
            error.message
          )
        }
      }
    }

    await logActivity(req.user, {
      type: 'upload',
      title: 'Document uploaded',
      documentName: doc.originalName,
      detail: `${doc.type} · ${(doc.size / 1024 / 1024).toFixed(2)} MB`,
    })

    return res.status(201).json({
      document: publicDocument(doc),
    })

  } catch (err) {
    if (doc) {
      await doc.deleteOne().catch(() => {})
    }

    await removeFile(req.file)

    throw err
  }
})

// LIST DOCUMENTS
export const listDocuments = asyncHandler(async (req, res) => {
  const search = asString(req.query.search).slice(0, 100)

  const filter = {
    user: req.user._id,
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

    filter.originalName = mongoose.trusted({
      $regex: escaped,
      $options: 'i',
    })
  }

  const documents = await Document.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)

  res.json({
    documents: documents.map(publicDocument),
  })
})

// GET SINGLE DOCUMENT
export const getDocument = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)

  if (!doc) {
    return res.status(404).json({
      message: 'Document not found.',
    })
  }

  res.json({
    document: publicDocument(doc),
  })
})

// DOWNLOAD ORIGINAL DOCUMENT
export const downloadDocument = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)

  if (!doc) {
    return res.status(404).json({
      message: 'Document not found.',
    })
  }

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
      if (err && !res.headersSent) {
        res.status(404).json({
          message: 'The file is missing on the server.',
        })
      }
    }
  )
})

// DELETE DOCUMENT
export const deleteDocument = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)

  if (!doc) {
    return res.status(404).json({
      message: 'Document not found.',
    })
  }

  await fs.unlink(
    path.join(UPLOAD_DIR, doc.storedName)
  ).catch(() => {})

  await Message.deleteMany({
    document: doc._id,
  })

  await doc.deleteOne()

  res.json({
    message: 'Document deleted.',
  })
})

// GET CHAT MESSAGES
export const getMessages = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)

  if (!doc) {
    return res.status(404).json({
      message: 'Document not found.',
    })
  }

  const messages = await Message.find({
    document: doc._id,
  }).sort({ createdAt: 1 })

  res.json({ messages })
})

// CLEAR CHAT
export const clearMessages = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)

  if (!doc) {
    return res.status(404).json({
      message: 'Document not found.',
    })
  }

  await Message.deleteMany({
    document: doc._id,
    user: req.user._id,
  })

  res.json({
    message: 'Chat cleared.',
  })
})

// ASK QUESTION - RETRIEVAL AUGMENTED GENERATION
export const askQuestion = asyncHandler(async (req, res) => {
  const doc = await findOwned(req)

  if (!doc) {
    return res.status(404).json({
      message: 'Document not found.',
    })
  }

  const question = asString(req.body.question).trim()

  if (!question) {
    return res.status(400).json({
      message: 'Question is required.',
    })
  }

  if (question.length > MAX_QUESTION_LENGTH) {
    return res.status(400).json({
      message: `Question must be at most ${MAX_QUESTION_LENGTH} characters.`,
    })
  }

  // Step 1: Retrieve relevant passages from the document.
  const relevantChunks = await searchChunks(
    doc._id,
    question,
    4
  )

  if (!relevantChunks || relevantChunks.length === 0) {
    return res.status(409).json({
      message:
        'No indexed passages are available for this document. Please upload the document again and try.',
    })
  }

  // Step 2: Prepare retrieved passages for Qwen3.
  const context = relevantChunks
    .map((chunk) =>
      `[Excerpt ${chunk.index + 1}]\n${chunk.content}`
    )
    .join('\n\n')

  // Step 3: Generate a document-grounded answer.
  const answer = await generateAnswer(
    question,
    context
  )

  // Step 4: Save the user question.
  const userMessage = await Message.create({
    user: req.user._id,
    document: doc._id,
    role: 'user',
    content: question,
  })

  // Step 5: Save the AI answer.
  const aiMessage = await Message.create({
    user: req.user._id,
    document: doc._id,
    role: 'ai',
    content: answer,
    citations: [],
  })

  // Step 6: Record activity.
  await logActivity(req.user, {
    type: 'question',
    title: 'Question answered',
    documentName: doc.originalName,
    detail: question,
  })

  return res.status(201).json({
    messages: [userMessage, aiMessage],
  })
})
