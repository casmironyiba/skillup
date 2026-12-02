import mongoose, { Schema, Model, Types } from 'mongoose'

export interface IEnrollment {
  _id: Types.ObjectId
  user: Types.ObjectId
  course: Types.ObjectId
  courseTitle?: string // denormalized for quick display
  enrolledAt: Date
  progress: number // 0-100
  completedLessons: string[]
  lastAccessedAt?: Date
  completedAt?: Date
  certificateId?: string
  createdAt: Date
  updatedAt: Date
}

const EnrollmentSchema = new Schema<IEnrollment>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    courseTitle: String,
    enrolledAt: { type: Date, default: Date.now },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    completedLessons: { type: [String], default: [] },
    lastAccessedAt: Date,
    completedAt: Date,
    certificateId: String,
  },
  { timestamps: true }
)

// A user can enroll in a course only once
EnrollmentSchema.index({ user: 1, course: 1 }, { unique: true })

const Enrollment: Model<IEnrollment> =
  mongoose.models.Enrollment || mongoose.model<IEnrollment>('Enrollment', EnrollmentSchema)

export default Enrollment
