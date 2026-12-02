// app/api/admin/notifications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import connectDB from "@/lib/connectDB";
import User from "@/models/User";
import AdminNotification from "@/models/AdminNotification";
import UserNotification from "@/models/UserNotification";
import { requireAdminUser } from "@/lib/auth/requireAdmin";
import { escapeRegex } from "@/lib/escapeRegex";
import { AUDIENCES, PRIORITIES, MESSAGE_MAX, TITLE_MAX } from "@/types/Notification";

const CHUNK = 1000;

type Role = "student" | "instructor" | "admin";

// GET /api/admin/notifications?search=&recipient=&priority=&page=1&limit=10
export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if ("response" in auth) return auth.response;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const recipient = searchParams.get("recipient");
    const priority = searchParams.get("priority");
    const page = Math.max(Number(searchParams.get("page")) || 1, 1);
    const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 10, 1), 50);

    const filter: Record<string, any> = {};
    if (recipient) {
      if (!AUDIENCES.includes(recipient as any)) {
        return NextResponse.json({ error: "Invalid recipient" }, { status: 400 });
      }
      filter.recipient = recipient;
    }
    if (priority) {
      if (!PRIORITIES.includes(priority as any)) {
        return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
      }
      filter.priority = priority;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: rx }, { message: rx }];
    }

    await connectDB();

    const [rows, total, totals, readTotal] = await Promise.all([
      AdminNotification.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AdminNotification.countDocuments(filter),
      AdminNotification.aggregate([
        { $group: { _id: null, sent: { $sum: 1 }, recipients: { $sum: "$totalRecipients" } } },
      ]),
      UserNotification.countDocuments({ type: "admin", isRead: true }),
    ]);

    // Read counts come from the per-recipient rows, so they are always current.
    // sourceId is stored as a string, and aggregate() does not cast types, so match on strings.
    const ids = (rows as any[]).map((r) => String(r._id));
    const reads: { _id: string; count: number }[] = ids.length
      ? await UserNotification.aggregate([
          { $match: { sourceId: { $in: ids }, isRead: true } },
          { $group: { _id: "$sourceId", count: { $sum: 1 } } },
        ])
      : [];
    const readMap = new Map(reads.map((r) => [r._id, r.count]));

    const notifications = (rows as any[]).map((r) => ({
      id: String(r._id),
      title: r.title,
      message: r.message,
      recipient: r.recipient,
      priority: r.priority,
      sentBy: r.sentBy,
      sentByName: r.sentByName,
      createdAt: new Date(r.createdAt).toISOString(),
      readCount: readMap.get(String(r._id)) ?? 0,
      totalRecipients: r.totalRecipients,
      status: r.status,
      selectedUsers: r.selectedUsers,
      userType: r.userType,
    }));

    const sent = totals[0]?.sent ?? 0;
    const recipients = totals[0]?.recipients ?? 0;

    return NextResponse.json({
      notifications,
      total,
      pages: Math.max(Math.ceil(total / limit), 1),
      stats: {
        totalSent: sent,
        totalRecipients: recipients,
        readRate: recipients ? Math.round((readTotal / recipients) * 100) : 0,
      },
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

// POST /api/admin/notifications
// { title, message, priority, audience, userType?, userIds? }
// Recipients are worked out here, never trusted from the browser.
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser();
    if ("response" in auth) return auth.response;
    const admin = auth.user;

    const body = await req.json().catch(() => null);
    const title = String(body?.title ?? "").trim();
    const message = String(body?.message ?? "").trim();
    const priority = body?.priority ?? "normal";
    const audience = body?.audience;

    if (!title || !message) {
      return NextResponse.json({ error: "Title and message are required" }, { status: 400 });
    }
    if (title.length > TITLE_MAX || message.length > MESSAGE_MAX) {
      return NextResponse.json({ error: "Title or message is too long" }, { status: 400 });
    }
    if (!PRIORITIES.includes(priority) || !AUDIENCES.includes(audience)) {
      return NextResponse.json({ error: "Invalid priority or audience" }, { status: 400 });
    }

    await connectDB();

    let recipientIds: string[];
    let userType: Role | undefined;
    let selectedUsers: string[] | undefined;

    if (audience === "individual") {
      userType =
        body?.userType === "instructor" ? "instructor" : body?.userType === "admin" ? "admin" : "student";
      const requested: string[] = Array.isArray(body?.userIds)
        ? [...new Set<string>(body.userIds.map(String))]
        : [];

      if (requested.length === 0 || requested.length > 5000 || !requested.every(isValidObjectId)) {
        return NextResponse.json({ error: "Select at least one valid user" }, { status: 400 });
      }

      // Only deliver to accounts that exist and have the chosen role.
      const found = await User.find({ _id: { $in: requested }, userType })
        .select("_id")
        .lean();
      recipientIds = found.map((u) => String(u._id));
      selectedUsers = recipientIds;
    } else {
      const roles: Role[] =
        audience === "students"
          ? ["student"]
          : audience === "instructors"
            ? ["instructor"]
            : audience === "admins"
              ? ["admin"]
              : ["student", "instructor", "admin"]; // everyone

      const found = await User.find({ userType: { $in: roles } })
        .select("_id")
        .lean();
      recipientIds = found.map((u) => String(u._id));
    }

    if (recipientIds.length === 0) {
      return NextResponse.json({ error: "No matching recipients found" }, { status: 404 });
    }

    const notification = await AdminNotification.create({
      title,
      message,
      recipient: audience,
      priority,
      sentBy: admin.id,
      sentByName: admin.name || "Admin",
      totalRecipients: recipientIds.length,
      status: "sent",
      selectedUsers,
      userType,
    });
    const sourceId = String(notification._id);

    try {
      for (let i = 0; i < recipientIds.length; i += CHUNK) {
        await UserNotification.insertMany(
          recipientIds.slice(i, i + CHUNK).map((userId) => ({
            userId,
            type: "admin",
            sourceId,
            title,
            message,
            priority,
            recipient: audience,
            isRead: false,
            createdByName: admin.name || "Admin",
          })),
          { ordered: false }
        );
      }
    } catch (error) {
      // Don't leave a history entry that promises more recipients than were written.
      await Promise.all([
        UserNotification.deleteMany({ sourceId }),
        AdminNotification.findByIdAndDelete(sourceId),
      ]);
      throw error;
    }

    return NextResponse.json(
      { message: "Notification sent", id: sourceId, recipients: recipientIds.length },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error sending notification:", error);
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
  }
}

