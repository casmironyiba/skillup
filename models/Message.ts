// models/Message.ts
import mongoose, { Schema, Model, Types } from 'mongoose'

export interface IMessage {
  _id: Types.ObjectId
  senderId: Types.ObjectId
  recipientId: Types.ObjectId
  courseId: Types.ObjectId
  message: string
  type: 'individual' | 'broadcast'
  read: boolean
  createdAt: Date
  updatedAt: Date
}

const MessageSchema = new Schema<IMessage>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    type: { type: String, enum: ['individual', 'broadcast'], required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
)

// Inbox queries: a student's newest messages, unread first
MessageSchema.index({ recipientId: 1, read: 1, createdAt: -1 })

const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema)

export default Message

