import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { asyncHandler, asString } from '../utils.js'

const ONE_DAY = 24 * 60 * 60
const THIRTY_DAYS = 30 * ONE_DAY
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const signToken = (id, expiresInSeconds) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: expiresInSeconds })

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, settings: u.settings })

// bcrypt only uses the first 72 bytes of a password, so longer ones are rejected instead of silently truncated
const passwordProblem = (password) => {
  if (typeof password !== 'string' || !password) return 'Password is required.'
  if (password.length < 8) return 'Password must contain at least 8 characters.'
  if (Buffer.byteLength(password) > 72) return 'Password must be at most 72 bytes long.'
  return null
}

// used to keep login timing the same whether or not the email exists
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12)

export const register = asyncHandler(async (req, res) => {
  const name = asString(req.body.name)
  const email = asString(req.body.email).toLowerCase()
  const { password } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required.' })
  }
  if (name.length > 80) return res.status(400).json({ message: 'Name is too long.' })
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Please enter a valid email.' })
  const problem = passwordProblem(password)
  if (problem) return res.status(400).json({ message: problem })

  const exists = await User.findOne({ email })
  if (exists) return res.status(409).json({ message: 'Email is already registered.' })

  // role is never taken from the request body
  const user = await User.create({ name, email, password })
  res.status(201).json({ token: signToken(user._id, ONE_DAY), user: publicUser(user) })
})

export const login = asyncHandler(async (req, res) => {
  const email = asString(req.body.email).toLowerCase()
  const { password, remember } = req.body
  if (!email || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Email and password are required.' })
  }

  const user = await User.findOne({ email }).select('+password')
  const ok = user ? await user.matchPassword(password) : await bcrypt.compare(password, DUMMY_HASH).then(() => false)
  if (!ok) return res.status(401).json({ message: 'Invalid email or password.' })

  res.json({ token: signToken(user._id, remember === true ? THIRTY_DAYS : ONE_DAY), user: publicUser(user) })
})

export const me = (req, res) => res.json({ user: publicUser(req.user) })

export const updateProfile = asyncHandler(async (req, res) => {
  const name = asString(req.body.name)
  if (!name) return res.status(400).json({ message: 'Name is required.' })
  if (name.length > 80) return res.status(400).json({ message: 'Name is too long.' })
  req.user.name = name
  await req.user.save()
  res.json({ user: publicUser(req.user) })
})

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body
  if (typeof currentPassword !== 'string' || !currentPassword) {
    return res.status(400).json({ message: 'Current password is required.' })
  }
  const problem = passwordProblem(newPassword)
  if (problem) return res.status(400).json({ message: problem })
  if (newPassword === currentPassword) {
    return res.status(400).json({ message: 'New password must be different from the current one.' })
  }

  const user = await User.findById(req.user._id).select('+password')
  if (!(await user.matchPassword(currentPassword))) {
    // 400, not 401: the session itself is valid, so the client must not treat this as "signed out"
    return res.status(400).json({ message: 'Current password is incorrect.' })
  }

  user.password = newPassword // hashed + passwordChangedAt set by the pre-save hook
  await user.save()

  // every older token is now invalid; hand back a fresh one with the same lifetime as the current session
  const lifetime = req.auth.exp - req.auth.iat
  res.json({ token: signToken(user._id, lifetime), user: publicUser(user) })
})
