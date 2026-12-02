// models/Review.ts
import mongoose, { Schema, Model, Types } from 'mongoose'

export interface IReview {
  _id: Types.ObjectId
  courseId: Types.ObjectId
  userId: Types.ObjectId
  rating: number
  comment?: string
  createdAt: Date
  updatedAt: Date
}

const ReviewSchema = new Schema<IReview>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
)

// One review per student per course
ReviewSchema.index({ courseId: 1, userId: 1 }, { unique: true })

const Review: Model<IReview> =
  mongoose.models.Review || mongoose.model<IReview>('Review', ReviewSchema)

export default Review

