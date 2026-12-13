import mammoth from 'mammoth'
import path from 'path'
import { UPLOAD_DIR } from '../middleware/upload.js'

export async function extractDocxText(storedName) {
  const filePath = path.join(UPLOAD_DIR, storedName)

  const result = await mammoth.extractRawText({ path: filePath })
  const text = result.value.trim()

  if (!text) {
    throw new Error('No readable text found in DOCX document.')
  }

  return text
}