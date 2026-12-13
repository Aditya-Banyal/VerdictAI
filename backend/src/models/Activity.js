import mongoose from 'mongoose'

export const ACTIVITY_TYPES = ['upload', 'question', 'citation', 'risk', 'summary']

const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    title: { type: String, required: true },
    documentName: { type: String },
    detail: { type: String, maxlength: 2000 },
  },
  { timestamps: true }
)

// history list, newest first (optionally filtered by type)
activitySchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('Activity', activitySchema)
