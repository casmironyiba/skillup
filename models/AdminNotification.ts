import mongoose, { Schema } from "mongoose";
import { AUDIENCES, PRIORITIES } from "@/types/notification";

// One document per notification an admin sends (the history list).
const AdminNotificationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    recipient: { type: String, enum: AUDIENCES, required: true, index: true },
    priority: { type: String, enum: PRIORITIES, default: "normal", index: true },
    sentBy: { type: String, required: true },
    sentByName: { type: String, default: "Admin" },
    totalRecipients: { type: Number, default: 0 },
    status: { type: String, enum: ["sent", "draft"], default: "sent" },
    selectedUsers: { type: [String], default: undefined },
    userType: { type: String, enum: ["student", "instructor"] },
  },
  { timestamps: true } // createdAt, updatedAt
);

AdminNotificationSchema.index({ createdAt: -1 });

const AdminNotification =
  mongoose.models.AdminNotification ||
  mongoose.model("AdminNotification", AdminNotificationSchema);

export default AdminNotification;
