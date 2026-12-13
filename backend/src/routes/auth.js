import { Router } from 'express'
import { register, login, me, updateProfile, changePassword } from '../controllers/authController.js'
import { protect } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'

const router = Router()

// slow down password guessing / mass sign-ups
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_MAX) || 20,
  message: 'Too many attempts. Please try again in a few minutes.',
})

router.post('/register', authLimiter, register)
router.post('/login', authLimiter, login)
router.get('/me', protect, me)
router.put('/profile', protect, updateProfile)
router.put('/password', protect, authLimiter, changePassword)
export default router
