// models/ContactMessage.ts
import mongoose, { Schema, Model } from 'mongoose'

export const CONTACT_CATEGORIES = ['general', 'support', 'billing', 'partnership', 'feedback'] as const

export interface IContactMessage {
  name: string
  email: string
  subject: string
  category: (typeof CONTACT_CATEGORIES)[number]
  message: string
  status: 'new' | 'read' | 'replied' | 'archived'
  userId?: string // set when the sender was signed in
  ipHash?: string // salted hash, used only to limit spam. The raw IP is never stored.
  createdAt?: Date
  updatedAt?: Date
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, index: true },
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 150 },
    category: { type: String, enum: CONTACT_CATEGORIES, default: 'general', index: true },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    status: { type: String, enum: ['new', 'read', 'replied', 'archived'], default: 'new', index: true },
    userId: { type: String, index: true },
    ipHash: { type: String, index: true },
  },
  { timestamps: true }
)

ContactMessageSchema.index({ status: 1, createdAt: -1 })

const ContactMessage: Model<IContactMessage> =
  (mongoose.models.ContactMessage as Model<IContactMessage>) || mongoose.model<IContactMessage>('ContactMessage', ContactMessageSchema)

export default ContactMessage
