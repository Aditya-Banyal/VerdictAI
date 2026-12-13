import { Router } from 'express'
import { protect, authorize } from '../middleware/auth.js'
import { listUsers } from '../controllers/miscController.js'

const router = Router()
router.use(protect, authorize('admin'))
router.get('/users', listUsers)
export default router
