import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: [80, 'Name is too long.'] },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [EMAIL_RE, 'Please enter a valid email.'],
    },
    password: { type: String, required: true, minlength: [8, 'Password must contain at least 8 characters.'], select: false },
    passwordChangedAt: { type: Date, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    settings: {
      emailNotifications: { type: Boolean, default: true },
      citationMode: { type: Boolean, default: true },
      autoSummarize: { type: Boolean, default: false },
      saveHistory: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
)

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  this.password = await bcrypt.hash(this.password, 12)
  if (!this.isNew) this.passwordChangedAt = new Date()
  next()
})

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password)
}

export default mongoose.model('User', userSchema)
