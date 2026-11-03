// app/api/notifications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { requireUser, fail } from "@/lib/auth/requireUser";
import { serialize } from "@/lib/serialize";
import User from "@/models/User";
import Course from "@/models/Course";
import CourseProgress from "@/models/CourseProgress";
import NotificationModel from "@/models/Notification";
import UserNotification from "@/models/UserNotification";

// GET /api/notifications?filter=unread|individual|broadcast
// The signed-in user's own notifications (replaces every listenUser/Student/Instructor/Unread/... listener)
export async function GET(req: NextRequest) {
  const ctx = await requireUser();
  if (ctx instanceof NextResponse) return ctx;

  const filter = new URL(req.url).searchParams.get("filter");
  const query: Record<string, any> = { userId: ctx.id };
  if (filter === "unread") query.isRead = false;
  else if (filter === "individual" || filter === "broadcast") query.notificationType = filter;

  const [notifications, unreadCount] = await Promise.all([
    UserNotification.find(query).sort({ createdAt: -1 }).limit(200).lean(),
    UserNotification.countDocuments({ userId: ctx.id, isRead: false }),
  ]);

  return NextResponse.json({ notifications: serialize(notifications), unreadCount });
}

const RECIPIENT_TYPES = ["students", "instructors", "course-students", "all"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

// POST /api/notifications  (replaces the sendNotification server action)
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireUser(["admin", "instructor"]);
    if (ctx instanceof NextResponse) return ctx;

    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const message = String(body.message ?? "").trim();
    const recipientType = body.recipientType as (typeof RECIPIENT_TYPES)[number];
    const priority = PRIORITIES.includes(body.priority) ? body.priority : "normal";
    const courseId = body.courseId as string | undefined;

    if (!title || !message) return fail(400, "Title and message are required");
    if (!RECIPIENT_TYPES.includes(recipientType)) return fail(400, "Invalid recipient type");

    // Instructors can only message students of their own courses
    if (ctx.role === "instructor") {
      if (recipientType !== "course-students") return fail(403, "Instructors can only notify their course students");
    }
    if (recipientType === "course-students") {
      if (!courseId || !isValidObjectId(courseId)) return fail(400, "A valid courseId is required");
      if (ctx.role === "instructor") {
        const owns = await Course.exists({ _id: courseId, instructorId: ctx.id });
        if (!owns) return fail(403, "You can only notify students of your own courses");
      }
    }

    // Resolve recipients
    let recipientIds: string[] = [];
    if (recipientType === "course-students") {
      recipientIds = (await CourseProgress.distinct("userId", { courseId })).map(String);
    } else {
      const types =
        recipientType === "students" ? ["student"] : recipientType === "instructors" ? ["instructor"] : ["student", "instructor"];
      const users = await User.find({ "publicMetadata.userType": { $in: types }, isActive: { $ne: false } })
        .select("_id")
        .lean();
      recipientIds = users.map((u: any) => String(u._id));
    }
    recipientIds = recipientIds.filter((id) => id !== ctx.id);

    if (recipientIds.length === 0) return fail(400, "No recipients found");

    const recipient = recipientType === "all" ? "all" : recipientType === "instructors" ? "instructors" : "students";

    const source = await NotificationModel.create({
      title,
      message,
      recipient,
      priority,
      sentBy: ctx.id,
      sentByName: ctx.name,
      totalRecipients: recipientIds.length,
      status: "sent",
      notificationType: "broadcast",
      userType: recipientType === "all" ? null : recipientType === "instructors" ? "instructor" : "student",
      courseId: recipientType === "course-students" ? courseId : undefined,
    });

    await UserNotification.insertMany(
      recipientIds.map((userId) => ({
        userId,
        type: ctx.role,
        sourceId: source._id,
        title,
        message,
        priority,
        recipient,
        notificationType: "broadcast",
        createdBy: ctx.id,
        createdByName: ctx.name,
        createdByRole: ctx.role,
      })),
      { ordered: false }
    );

    return NextResponse.json(
      { success: true, message: `Notification sent to ${recipientIds.length} recipient${recipientIds.length === 1 ? "" : "s"}` },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error sending notification:", error);
    return fail(500, "Failed to send notification");
  }
}
