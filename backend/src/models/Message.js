import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    role: { type: String, enum: ['user', 'ai'], required: true },
    content: { type: String, required: true, maxlength: 20000 },
    citations: [{ _id: false, page: Number, text: String }],
  },
  { timestamps: true }
)

// chat transcript of one document, oldest first
messageSchema.index({ document: 1, createdAt: 1 })

export default mongoose.model('Message', messageSchema)
