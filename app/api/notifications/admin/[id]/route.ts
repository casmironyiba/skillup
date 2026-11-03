// app/api/notifications/admin/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { requireUser, fail } from "@/lib/auth/requireUser";
import NotificationModel from "@/models/Notification";
import UserNotification from "@/models/UserNotification";

// DELETE → removes the broadcast and every recipient's copy
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireUser(["admin"]);
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  if (!isValidObjectId(id)) return fail(400, "Invalid id");

  await Promise.all([NotificationModel.deleteOne({ _id: id }), UserNotification.deleteMany({ sourceId: id })]);
  return NextResponse.json({ success: true });
}
