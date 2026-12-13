import multer from 'multer'
import path from 'path'
import crypto from 'crypto'
import fs from 'fs'
import fsp from 'fs/promises'
import { fileURLToPath } from 'url'

// Always <backend>/uploads, no matter which directory the server is started from.
export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads')
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB, same as the frontend

// mime type -> label + the extension WE choose (never the one the client sent)
const ALLOWED = {
  'application/pdf': { label: 'PDF', ext: '.pdf' },
  'application/msword': { label: 'DOC', ext: '.doc' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { label: 'DOCX', ext: '.docx' },
  'image/png': { label: 'PNG', ext: '.png' },
  'image/jpeg': { label: 'JPG', ext: '.jpg' },
}

export const fileTypeLabel = (mime) => ALLOWED[mime]?.label

// The Content-Type header sent by the browser is trivially spoofable, so we also check
// the first bytes of the saved file ("magic numbers").
const SIGNATURES = {
  'application/pdf': (b) => b.subarray(0, 1024).includes('%PDF-'),
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'application/msword': (b) => b.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])),
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': (b) =>
    b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04, // ZIP container
}

// multer hands file names over decoded as latin1; recover UTF-8 names (e.g. "करार.pdf", "café.pdf")
function cleanFileName(name = '') {
  let fixed = name
  if (!/[^\u0000-\u00ff]/.test(name)) {
    const decoded = Buffer.from(name, 'latin1').toString('utf8')
    if (!decoded.includes('\uFFFD')) fixed = decoded
  }
  return path.basename(fixed.replace(/\\/g, '/')).replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 200) || 'document'
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    // random name + extension derived from the verified mime type
    cb(null, crypto.randomBytes(16).toString('hex') + ALLOWED[file.mimetype].ext)
  },
})

const fileFilter = (req, file, cb) => {
  if (!ALLOWED[file.mimetype]) {
    const err = new Error('Please select a PDF, DOC, DOCX, PNG, or JPG file.')
    err.status = 400
    return cb(err)
  }
  file.originalname = cleanFileName(file.originalname)
  cb(null, true)
}

const multerUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 5, parts: 10 },
})

async function removeFile(file) {
  if (file?.path) await fsp.unlink(file.path).catch(() => {})
}
export { removeFile }

// After multer: reject empty files and files whose content does not match the claimed type.
async function verifyContent(req, res, next) {
  const file = req.file
  if (!file) return next()
  try {
    if (file.size === 0) {
      await removeFile(file)
      return res.status(400).json({ message: 'The uploaded file is empty.' })
    }
    const handle = await fsp.open(file.path, 'r')
    const buf = Buffer.alloc(1024)
    const { bytesRead } = await handle.read(buf, 0, 1024, 0)
    await handle.close()
    if (!SIGNATURES[file.mimetype](buf.subarray(0, bytesRead))) {
      await removeFile(file)
      return res.status(400).json({ message: 'File content does not match its file type.' })
    }
    next()
  } catch (err) {
    await removeFile(file)
    next(err)
  }
}

// use as:  router.post('/', uploadSingle, handler)
export const uploadSingle = [multerUpload.single('file'), verifyContent]
