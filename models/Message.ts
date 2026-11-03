import { Schema } from "mongoose"

// models/Message.ts
const MessageSchema = new Schema(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    message: { type: String, required: true, maxlength: 2000 },
    type: { type: String, enum: ['individual', 'broadcast'], required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
)

// models/UserNotification.ts: reuse your existing one if you already converted notifications
const UserNotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: String,
    message: String,
    courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
    type: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
)
