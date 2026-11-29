import mongoose, { Schema, Model, Types } from 'mongoose'
import { FEEDBACK_CATEGORIES, FEEDBACK_SENTIMENTS, FEEDBACK_STATUSES, FEEDBACK_LIMITS } from '@/lib/feedbackConstants'

export interface IStudentFeedback {
  _id: Types.ObjectId
  studentId: Types.ObjectId // always stored (for the student's own history); never sent to instructors
  courseId: Types.ObjectId
  instructorId: Types.ObjectId
  courseName: string
  courseCode?: string
  category: (typeof FEEDBACK_CATEGORIES)[number]
  subject: string
  message: string
  rating: number
  sentiment: (typeof FEEDBACK_SENTIMENTS)[number]
  isAnonymous: boolean
  status: (typeof FEEDBACK_STATUSES)[number]
  response?: string
  responseAt?: Date
  respondedBy?: Types.ObjectId
  reviewedAt?: Date
  reviewedBy?: Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const StudentFeedbackSchema = new Schema<IStudentFeedback>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseName: { type: String, required: true },
    courseCode: String,
    category: { type: String, enum: FEEDBACK_CATEGORIES, required: true },
    subject: { type: String, required: true, trim: true, maxlength: FEEDBACK_LIMITS.subject },
    message: { type: String, required: true, trim: true, maxlength: FEEDBACK_LIMITS.message },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    sentiment: { type: String, enum: FEEDBACK_SENTIMENTS, default: 'neutral' },
    isAnonymous: { type: Boolean, default: false },
    status: { type: String, enum: FEEDBACK_STATUSES, default: 'submitted' },
    response: { type: String, maxlength: FEEDBACK_LIMITS.message },
    responseAt: Date,
    respondedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
)

StudentFeedbackSchema.index({ studentId: 1, createdAt: -1 })
StudentFeedbackSchema.index({ instructorId: 1, status: 1, createdAt: -1 })
StudentFeedbackSchema.index({ courseId: 1, createdAt: -1 })

const StudentFeedback: Model<IStudentFeedback> =
  mongoose.models.StudentFeedback || mongoose.model<IStudentFeedback>('StudentFeedback', StudentFeedbackSchema)

export default StudentFeedback
