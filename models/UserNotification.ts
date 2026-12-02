// models/UserNotification.ts  (one row per recipient, formerly "userNotifications")
import mongoose, { Schema, Model, Types } from "mongoose";

export type NotificationType = "admin" | "instructor" | "feedback";

export interface IUserNotificationDoc {
  userId: Types.ObjectId;
  type: NotificationType;
  sourceId: Types.ObjectId;
  title: string;
  message: string;
  priority: "low" | "normal" | "high" | "urgent";
  recipient: "students" | "instructors" | "all" | "individual";
  notificationType: "broadcast" | "individual";
  courseId?: Types.ObjectId;
  courseName?: string;
  isRead: boolean;
  readAt?: Date;
  createdBy?: Types.ObjectId; // omitted for feedback sent to an instructor, so anonymous feedback stays anonymous
  createdByName: string;
  createdByRole?: "admin" | "instructor";
}

// Admin and instructor notifications always record who sent them
const requiredUnlessFeedback = function (this: IUserNotificationDoc) {
  return this.type !== "feedback";
};

const UserNotificationSchema = new Schema<IUserNotificationDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["admin", "instructor", "feedback"], required: true },
    sourceId: { type: Schema.Types.ObjectId, required: true, index: true }, // the notification or feedback this row came from
    title: { type: String, required: true },
    message: { type: String, required: true },
    priority: { type: String, enum: ["low", "normal", "high", "urgent"], default: "normal" },
    recipient: { type: String, enum: ["students", "instructors", "all", "individual"], required: true },
    notificationType: { type: String, enum: ["broadcast", "individual"], default: "broadcast" },
    courseId: { type: Schema.Types.ObjectId, ref: "Course" },
    courseName: String,
    isRead: { type: Boolean, default: false },
    readAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: requiredUnlessFeedback },
    createdByName: { type: String, required: true },
    createdByRole: { type: String, enum: ["admin", "instructor"], required: requiredUnlessFeedback },
  },
  { timestamps: true }
);

UserNotificationSchema.index({ userId: 1, createdAt: -1 });
UserNotificationSchema.index({ userId: 1, isRead: 1 });

const UserNotification: Model<IUserNotificationDoc> =
  mongoose.models.UserNotification || mongoose.model<IUserNotificationDoc>("UserNotification", UserNotificationSchema);

export default UserNotification;
