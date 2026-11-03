// app/api/notifications/admin/route.ts
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { serialize } from "@/lib/serialize";
import NotificationModel from "@/models/Notification";

// GET /api/notifications/admin?recipient=&priority=&notificationType=&userType=
export async function GET(req: NextRequest) {
  const ctx = await requireUser(["admin"]);
  if (ctx instanceof NextResponse) return ctx;

  const p = new URL(req.url).searchParams;
  const filter: Record<string, string> = {};
  for (const key of ["recipient", "priority", "notificationType", "userType"]) {
    const v = p.get(key);
    if (v) filter[key] = v; // invalid values simply match nothing (the schema enums guard writes)
  }

  const notifications = await NotificationModel.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  return NextResponse.json({ notifications: serialize(notifications) });
}
