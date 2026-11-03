import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import connectDB from "@/lib/connectDB";
import Course from "@/models/Course";
import { serialize } from "@/lib/serialize";

// GET /api/courses/:id  -> full course including the chapters tree
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> } // Next 15: params is a Promise
) {
  try {
    const { courseId:id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid course id" }, { status: 400 });
    }

    await connectDB();

    const course = await Course.findById(id).lean();

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    // Optional: hide unpublished courses from the public preview page.
    // if (!["Approved", "Published"].includes(course.status)) {
    //   return NextResponse.json({ error: "Course not found" }, { status: 404 });
    // }

    return NextResponse.json({ course: serialize(course) });
  } catch (error) {
    console.error("Error fetching course:", error);
    return NextResponse.json({ error: "Failed to fetch course" }, { status: 500 });
  }
}
