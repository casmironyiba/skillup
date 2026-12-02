// models/Notification.ts  (the admin-level record, formerly the "notifications" collection)
import mongoose, { Schema, Model, Types } from "mongoose";

export interface INotificationDoc {
  title: string;
  message: string;
  recipient: "students" | "instructors" | "all" | "individual";
  priority: "low" | "normal" | "high" | "urgent";
  sentBy: Types.ObjectId;
  sentByName: string;
  readCount: number;
  totalRecipients: number;
  status: "sent" | "draft";
  notificationType: "broadcast" | "individual";
  userType: "student" | "instructor" | null;
  selectedUsers: Types.ObjectId[];
  courseId?: Types.ObjectId;
}

const NotificationSchema = new Schema<INotificationDoc>(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    recipient: { type: String, enum: ["students", "instructors", "all", "individual"], required: true, index: true },
    priority: { type: String, enum: ["low", "normal", "high", "urgent"], default: "normal", index: true },
    sentBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sentByName: { type: String, required: true },
    readCount: { type: Number, default: 0 },
    totalRecipients: { type: Number, default: 0 },
    status: { type: String, enum: ["sent", "draft"], default: "sent" },
    notificationType: { type: String, enum: ["broadcast", "individual"], default: "broadcast" },
    userType: { type: String, enum: ["student", "instructor"], default: null },
    selectedUsers: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    courseId: { type: Schema.Types.ObjectId, ref: "Course" },
  },
  { timestamps: true }
);

const NotificationModel: Model<INotificationDoc> =
  mongoose.models.Notification || mongoose.model<INotificationDoc>("Notification", NotificationSchema);

export default NotificationModel;
