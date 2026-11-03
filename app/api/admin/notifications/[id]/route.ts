import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import connectDB from "@/lib/connectDB";
import AdminNotification from "@/models/AdminNotification";
import UserNotification from "@/models/UserNotification";
import { requireAdmin } from "@/lib/auth/requireAdmin";

// DELETE /api/admin/notifications/:id
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> } // Next 15: params is a Promise
) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid notification id" }, { status: 400 });
    }

    await connectDB();

    const existing = await AdminNotification.findById(id).select("_id").lean();
    if (!existing) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    // Recipient rows first, so a failure never leaves orphans nobody can find.
    await UserNotification.deleteMany({ sourceId: id, type: "admin" });
    await AdminNotification.findByIdAndDelete(id);

    return NextResponse.json({ message: "Notification deleted" });
  } catch (error) {
    console.error("Error deleting notification:", error);
    return NextResponse.json({ error: "Failed to delete notification" }, { status: 500 });
  }
}


