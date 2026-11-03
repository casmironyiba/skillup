// app/api/notifications/meta/route.ts
// Replaces getNotificationLogs + getUserCounts + getInstructorCourses
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { serialize } from "@/lib/serialize";
import User from "@/models/User";
import Course from "@/models/Course";
import NotificationModel from "@/models/Notification";

export async function GET() {
  const ctx = await requireUser();
  if (ctx instanceof NextResponse) return ctx;

  const logs =
    ctx.role === "student"
      ? []
      : await NotificationModel.find({ sentBy: ctx.id }).sort({ createdAt: -1 }).limit(50).lean();

  let userCounts = { students: 0, instructors: 0 };
  let courses: any[] = [];

  if (ctx.role === "admin") {
    const [students, instructors] = await Promise.all([
      User.countDocuments({ "publicMetadata.userType": "student" }),
      User.countDocuments({ "publicMetadata.userType": "instructor" }),
    ]);
    userCounts = { students, instructors };
  } else if (ctx.role === "instructor") {
    courses = await Course.find({ instructorId: ctx.id })
      .select("title code status image enrollmentCount")
      .sort({ createdAt: -1 })
      .lean();
  }

  return NextResponse.json({ logs: serialize(logs), userCounts, courses: serialize(courses) });
}
