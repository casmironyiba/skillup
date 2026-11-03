// models/UserNotification.ts  (one row per recipient, formerly "userNotifications")
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IUserNotificationDoc {
  userId: Types.ObjectId;
  type: "admin" | "instructor";
  sourceId: Types.ObjectId;
  title: string;
  message: string;
  priority: "low" | "normal" | "high" | "urgent";
  recipient: "students" | "instructors" | "all" | "individual";
  notificationType: "broadcast" | "individual";
  isRead: boolean;
  readAt?: Date;
  createdBy: Types.ObjectId;
  createdByName: string;
  createdByRole: "admin" | "instructor";
}

const UserNotificationSchema = new Schema<IUserNotificationDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["admin", "instructor"], required: true },
    sourceId: { type: Schema.Types.ObjectId, ref: "Notification", required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    priority: { type: String, enum: ["low", "normal", "high", "urgent"], default: "normal" },
    recipient: { type: String, enum: ["students", "instructors", "all", "individual"], required: true },
    notificationType: { type: String, enum: ["broadcast", "individual"], default: "broadcast" },
    isRead: { type: Boolean, default: false },
    readAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    createdByName: { type: String, required: true },
    createdByRole: { type: String, enum: ["admin", "instructor"], required: true },
  },
  { timestamps: true }
);

UserNotificationSchema.index({ userId: 1, createdAt: -1 });
UserNotificationSchema.index({ userId: 1, isRead: 1 });

const UserNotification: Model<IUserNotificationDoc> =
  mongoose.models.UserNotification || mongoose.model<IUserNotificationDoc>("UserNotification", UserNotificationSchema);

export default UserNotification;
