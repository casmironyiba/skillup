// app/api/notifications/read-all/route.ts
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import NotificationModel from "@/models/Notification";
import UserNotification from "@/models/UserNotification";

export async function POST() {
  const ctx = await requireUser();
  if (ctx instanceof NextResponse) return ctx;

  const unread = await UserNotification.find({ userId: ctx.id, isRead: false }).select("sourceId").lean();
  if (unread.length) {
    await UserNotification.updateMany({ userId: ctx.id, isRead: false }, { isRead: true, readAt: new Date() });

    const perSource = new Map<string, number>();
    unread.forEach((n) => perSource.set(String(n.sourceId), (perSource.get(String(n.sourceId)) ?? 0) + 1));
    await NotificationModel.bulkWrite(
      [...perSource].map(([sourceId, n]) => ({ updateOne: { filter: { _id: sourceId }, update: { $inc: { readCount: n } } } }))
    );
  }
  return NextResponse.json({ success: true, unreadCount: 0 });
}
