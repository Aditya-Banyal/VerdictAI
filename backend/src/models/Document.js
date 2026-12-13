import mongoose from 'mongoose'

const documentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: { type: String, required: true, maxlength: 255 },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    type: { type: String, required: true }, // PDF, DOCX, PNG...
    size: { type: Number, required: true, min: 0 }, // bytes
    extractedText: { type: String, default: '' },
    pages: { type: Number, default: null },
    status: { type: String, enum: ['Processing', 'Indexed', 'Failed'], default: 'Processing' },
  },
  {
    timestamps: true,
    toJSON: {
      // the server-side file name is an internal detail: never send it to the browser
      transform: (doc, ret) => {
        delete ret.storedName
        delete ret.__v
        return ret
      },
    },
  }
)

// list/search for a user, newest first
documentSchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('Document', documentSchema)

