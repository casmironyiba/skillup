import mongoose, { Schema, models, model } from 'mongoose'

const InstructorNotificationSchema = new Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
    recipientType: { type: String, enum: ['course-students', 'selected-students'], required: true },
    courseId: { type: String, required: true, index: true },
    courseName: { type: String, default: '' },
    recipientCount: { type: Number, required: true },
    recipientIds: [{ type: String }],
    createdBy: { type: String, required: true, index: true },
    createdByName: { type: String, default: 'Instructor' },
  },
  { timestamps: true }
)

export default models.InstructorNotification ||
  model('InstructorNotification', InstructorNotificationSchema)
