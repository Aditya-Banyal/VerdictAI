import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'

// Authentication: who are you?
export async function protect(req, res, next) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authenticated.' })
  }

  let decoded
  try {
    decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token.' })
  }
  if (!mongoose.isValidObjectId(decoded.id)) {
    return res.status(401).json({ message: 'Invalid or expired token.' })
  }

  try {
    const user = await User.findById(decoded.id).select('+passwordChangedAt')
    if (!user) return res.status(401).json({ message: 'User no longer exists.' })

    // Tokens issued before the last password change are no longer valid.
    if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
      return res.status(401).json({ message: 'Password was changed. Please sign in again.' })
    }

    req.user = user
    req.auth = decoded // { id, iat, exp }
    next()
  } catch (err) {
    next(err) // database problems are a 500, not a 401
  }
}

// Authorization: what are you allowed to do? (role always comes from the database, never from the token)
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have permission to do this.' })
  }
  next()
}
