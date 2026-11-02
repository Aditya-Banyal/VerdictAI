import Activity from './models/Activity.js'

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// Express parses ?a[$ne]=x into objects/arrays. Only accept plain strings from the query/body.
export const asString = (value) => (typeof value === 'string' ? value.trim() : '')

// Respects the "Save history" setting
export async function logActivity(user, data) {
  if (!user.settings.saveHistory) return
  await Activity.create({ user: user._id, ...data })
}
