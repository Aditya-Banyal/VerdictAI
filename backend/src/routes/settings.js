import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { getSettings, updateSettings } from '../controllers/miscController.js'

const router = Router()
router.use(protect)
router.route('/').get(getSettings).put(updateSettings)
export default router
