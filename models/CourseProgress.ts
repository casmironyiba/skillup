
// models/CourseProgress.ts
import mongoose, { Schema, Model, Types } from "mongoose";

export interface ICourseProgressDoc {
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  currentSection?: string;
  completedSections: string[];
  totalProgress: number;
  lastWatchedAt?: Date;
  currentVideoTime?: number;
  currentVideoUrl?: string;
  sectionProgress: Record<string, number>;
}

const CourseProgressSchema = new Schema<ICourseProgressDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    currentSection: String,
    completedSections: { type: [String], default: [] },
    totalProgress: { type: Number, default: 0, min: 0, max: 100 },
    lastWatchedAt: Date,
    currentVideoTime: { type: Number, default: 0 },
    currentVideoUrl: String,
    sectionProgress: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

CourseProgressSchema.index({ userId: 1, courseId: 1 }, { unique: true });

const CourseProgress: Model<ICourseProgressDoc> =
  mongoose.models.CourseProgress ||
  mongoose.model<ICourseProgressDoc>("CourseProgress", CourseProgressSchema);

export default CourseProgress;
