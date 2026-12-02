// models/Course.ts
import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";
export type CourseStatus =
  | "Draft"
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Edited"
  | "Published";

export type MaterialType = "video" | "document" | "pdf" | "link" | "text" | "quiz" | "assignment";

export interface ICoursePreview {
  videoUrl?: string;
  title?: string;
  description?: string;
  thumbnail?: string;
}

export interface ILearningMaterial {
  _id?: Types.ObjectId;
  title: string;
  type: MaterialType;
  url?: string;
  description?: string;
  content?: string; // quiz / assignment instructions
  size?: number;
  isRequired?: boolean;
  duration?: number;
  order: number;
  // file details the editor records after a Cloudinary upload
  fileName?: string;
  fileType?: string; // MIME type
  fileSize?: number; // bytes
  uploadedAt?: Date;
}

export interface ISection {
  _id?: Types.ObjectId;
  title: string;
  description?: string;
  content?: string;
  video?: string;
  type?: string;
  duration?: number;
  isPublished: boolean;
  freePreview: boolean;
  order: number;
  learningMaterials: ILearningMaterial[];
}

export interface IChapter {
  _id?: Types.ObjectId;
  title: string;
  description?: string;
  isPublished: boolean;
  order: number;
  sections: ISection[];
}

export interface ICourseDoc extends Document {
  instructorId: Types.ObjectId;
  instructorName: string;
  instructorAvatar?: string;
  code: string;
  title: string;
  description?: string;
  category?: string;
  image?: string;
  thumbnails: string[];
  coursePreview?: ICoursePreview;
  price: number;
  level: CourseLevel;
  status: CourseStatus;
  rejectionReason?: string;
  lastUpdatedBy?: "admin" | "instructor";
  chapters: IChapter[];
  videoUrl: string[];
  revenue: number;
  rating: number;
  views: number;
  enrollmentCount: number;
  duration?: number; // total seconds
  createdAt: Date;
  updatedAt: Date;
  // virtuals
  isApproved: boolean;
  totalLessons: number;
}

const LearningMaterialSchema = new Schema<ILearningMaterial>({
  title: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ["video", "document", "pdf", "link", "text", "quiz", "assignment"],
    default: "document",
  },
  url: { type: String, default: "" },
  description: String,
  content: String,
  size: Number,
  isRequired: { type: Boolean, default: false },
  duration: Number,
  order: { type: Number, default: 0 },
  fileName: String,
  fileType: String,
  fileSize: Number,
  uploadedAt: Date,
});

const SectionSchema = new Schema<ISection>({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  content: String,
  video: String,
  type: String,
  duration: Number,
  isPublished: { type: Boolean, default: false },
  freePreview: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  learningMaterials: { type: [LearningMaterialSchema], default: [] },
});

const ChapterSchema = new Schema<IChapter>({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  isPublished: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  sections: { type: [SectionSchema], default: [] },
});

const CoursePreviewSchema = new Schema<ICoursePreview>(
  {
    videoUrl: String,
    title: String,
    description: String,
    thumbnail: String,
  },
  { _id: false }
);

const CourseSchema = new Schema<ICourseDoc>(
  {
    instructorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    instructorName: { type: String, required: true },
    instructorAvatar: String,

    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: String,
    category: { type: String, index: true },

    image: String,
    thumbnails: { type: [String], default: [] },
    coursePreview: CoursePreviewSchema,
    videoUrl: { type: [String], default: [] },

    price: { type: Number, default: 0, min: 0 },
    level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },

    status: {
      type: String,
      enum: ["Draft", "Pending", "Approved", "Rejected", "Edited", "Published"],
      default: "Draft",
      index: true,
    },
    rejectionReason: String,
    lastUpdatedBy: { type: String, enum: ["admin", "instructor"] },

    chapters: { type: [ChapterSchema], default: [] },

    revenue: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    views: { type: Number, default: 0 },
    enrollmentCount: { type: Number, default: 0 },
    duration: { type: Number, default: 0 },
  },
  {
    timestamps: true, // createdAt + updatedAt (replaces lastUpdatedAt)
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

CourseSchema.virtual("isApproved").get(function (this: ICourseDoc) {
  return this.status === "Approved" || this.status === "Published";
});

// Counts learning materials across all sections (the field is `learningMaterials`, not `materials`)
CourseSchema.virtual("totalLessons").get(function (this: ICourseDoc) {
  return this.chapters.reduce(
    (n, c) => n + c.sections.reduce((m, s) => m + s.learningMaterials.length, 0),
    0
  );
});

CourseSchema.index({ title: "text", description: "text", category: "text" });

const Course: Model<ICourseDoc> =
  mongoose.models.Course || mongoose.model<ICourseDoc>("Course", CourseSchema);

export default Course;

//
// // models/Course.ts
// import mongoose, { Schema, Document, Model, Types } from "mongoose";
//
// export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";
// export type CourseStatus =
//   | "Draft"
//   | "Pending"
//   | "Approved"
//   | "Rejected"
//   | "Edited"
//   | "Published";
//
// export interface ICoursePreview {
//   videoUrl?: string;
//   title?: string;
//   description?: string;
//   thumbnail?: string;
// }
//
// export interface ILearningMaterial {
//   _id?: Types.ObjectId;
//   title: string;
//   type: "video" | "document" | "pdf" | "link" | "text";
//   url?: string;
//   description?: string;
//   size?: number;
//   isRequired?: boolean;
//   duration?: number;
//   order: number;
// }
//
// export interface ISection {
//   _id?: Types.ObjectId;
//   title: string;
//   description?: string;
//   content?: string;
//   video?: string;
//   type?: string;
//   duration?: number;
//   isPublished: boolean;
//   freePreview: boolean;
//   order: number;
//   learningMaterials: ILearningMaterial[];
// }
//
// export interface IChapter {
//   _id?: Types.ObjectId;
//   title: string;
//   description?: string;
//   isPublished: boolean;
//   order: number;
//   sections: ISection[];
// }
//
// export interface ICourseDoc extends Document {
//   instructorId: Types.ObjectId;
//   instructorName: string;
//   instructorAvatar?: string;
//   code: string;
//   title: string;
//   description?: string;
//   category?: string;
//   image?: string;
//   thumbnails: string[];
//   coursePreview?: ICoursePreview;
//   price: number;
//   level: CourseLevel;
//   status: CourseStatus;
//   rejectionReason?: string;
//   lastUpdatedBy?: "admin" | "instructor";
//   chapters: IChapter[];
//   videoUrl: string[];
//   revenue: number;
//   rating: number;
//   views: number;
//   enrollmentCount: number;
//   duration?: number; // total seconds
//   createdAt: Date;
//   updatedAt: Date;
//   // virtuals
//   isApproved: boolean;
//   totalLessons: number;
// }
//
// const LearningMaterialSchema = new Schema<ILearningMaterial>({
//   title: { type: String, required: true, trim: true },
//   type: { type: String, enum: ["video", "document", "pdf", "link", "text"], default: "document" },
//   url: { type: String, default: "" },
//   description: String,
//   size: Number,
//   isRequired: { type: Boolean, default: false },
//   duration: Number,
//   order: { type: Number, default: 0 },
// });
//
// const SectionSchema = new Schema<ISection>({
//   title: { type: String, required: true, trim: true },
//   description: { type: String, default: "" },
//   content: String,
//   video: String,
//   type: String,
//   duration: Number,
//   isPublished: { type: Boolean, default: false },
//   freePreview: { type: Boolean, default: false },
//   order: { type: Number, default: 0 },
//   learningMaterials: { type: [LearningMaterialSchema], default: [] },
// });
//
// const ChapterSchema = new Schema<IChapter>({
//   title: { type: String, required: true, trim: true },
//   description: { type: String, default: "" },
//   isPublished: { type: Boolean, default: false },
//   order: { type: Number, default: 0 },
//   sections: { type: [SectionSchema], default: [] },
// });
//
// const CoursePreviewSchema = new Schema<ICoursePreview>(
//   {
//     videoUrl: String,
//     title: String,
//     description: String,
//     thumbnail: String,
//   },
//   { _id: false }
// );
//
// const CourseSchema = new Schema<ICourseDoc>(
//   {
//     instructorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
//     instructorName: { type: String, required: true },
//     instructorAvatar: String,
//
//     code: { type: String, required: true, unique: true, uppercase: true, trim: true },
//     title: { type: String, required: true, trim: true },
//     description: String,
//     category: { type: String, index: true },
//
//     image: String,
//     thumbnails: { type: [String], default: [] },
//     coursePreview: CoursePreviewSchema,
//     videoUrl: { type: [String], default: [] },
//
//     price: { type: Number, default: 0, min: 0 },
//     level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
//
//     status: {
//       type: String,
//       enum: ["Draft", "Pending", "Approved", "Rejected", "Edited", "Published"],
//       default: "Draft",
//       index: true,
//     },
//     rejectionReason: String,
//     lastUpdatedBy: { type: String, enum: ["admin", "instructor"] },
//
//     chapters: { type: [ChapterSchema], default: [] },
//
//     revenue: { type: Number, default: 0 },
//     rating: { type: Number, default: 0, min: 0, max: 5 },
//     views: { type: Number, default: 0 },
//     enrollmentCount: { type: Number, default: 0 },
//     duration: { type: Number, default: 0 },
//   },
//   {
//     timestamps: true, // createdAt + updatedAt (replaces lastUpdatedAt)
//     toJSON: { virtuals: true },
//     toObject: { virtuals: true },
//   }
// );
//
// CourseSchema.virtual("isApproved").get(function (this: ICourseDoc) {
//   return this.status === "Approved" || this.status === "Published";
// });
//
// CourseSchema.virtual("totalLessons").get(function (this: ICourseDoc) {
//   return this.chapters.reduce(
//     (n, c) => n + c.sections.reduce((m, s) => m + s.materials.length, 0),
//     0
//   );
// });
//
// CourseSchema.index({ title: "text", description: "text", category: "text" });
//
// const Course: Model<ICourseDoc> =
//   mongoose.models.Course || mongoose.model<ICourseDoc>("Course", CourseSchema);
//
// export default Course;
