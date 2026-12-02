// models/PasswordReset.ts
import mongoose, { Schema, Model } from 'mongoose'

export interface IPasswordReset {
  userId: string
  tokenHash: string // SHA-256 of the token in the email. The token itself is never stored.
  expiresAt: Date
  usedAt?: Date | null
  ipHash?: string
  createdAt?: Date
}

const PasswordResetSchema = new Schema<IPasswordReset>(
  {
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    // MongoDB removes the document a day after it expires, so the collection cleans itself
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 86_400 } },
    usedAt: { type: Date, default: null },
    ipHash: { type: String, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

const PasswordReset: Model<IPasswordReset> =
  (mongoose.models.PasswordReset as Model<IPasswordReset>) || mongoose.model<IPasswordReset>('PasswordReset', PasswordResetSchema)

export default PasswordReset
