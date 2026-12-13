import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { uploadSingle } from '../middleware/upload.js'
import {
  uploadDocument, listDocuments, getDocument, downloadDocument,
  deleteDocument, getMessages, clearMessages, askQuestion,
} from '../controllers/documentController.js'

const router = Router()
router.use(protect) // every document route requires login

router.route('/').get(listDocuments).post(uploadSingle, uploadDocument)
router.route('/:id').get(getDocument).delete(deleteDocument)
router.get('/:id/file', downloadDocument)
router.route('/:id/messages').get(getMessages).delete(clearMessages)
router.post('/:id/ask', askQuestion)

export default router
