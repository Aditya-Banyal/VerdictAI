import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { getHistory, clearHistory } from '../controllers/miscController.js'

const router = Router()
router.use(protect)
router.route('/').get(getHistory).delete(clearHistory)
export default router
