import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import  connectDB  from "@/lib/connectDB";
import Course from "@/models/Course";
import { serialize } from "@/lib/serialize";

const STATUSES = ["Draft", "Pending", "Approved", "Rejected", "Edited", "Published"];

// GET /api/courses
// Optional filters: ?category=Design  ?instructorId=<id>  ?status=Approved,Published
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const instructorId = searchParams.get("instructorId");
    const status = searchParams.get("status");

    const filter: Record<string, any> = {};

    if (category) filter.category = category;

    if (instructorId) {
      if (!isValidObjectId(instructorId)) {
        return NextResponse.json({ error: "Invalid instructorId" }, { status: 400 });
      }
      filter.instructorId = instructorId;
    }

    if (status) {
      const list = status.split(",").map((s) => s.trim());
      if (list.some((s) => !STATUSES.includes(s))) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      filter.status = { $in: list };
    }

    await connectDB();

    const courses = await Course.find(filter)
      .select("-chapters") // list view doesn't need the lesson tree
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ courses: serialize(courses) });
  } catch (error) {
    console.error("Error fetching courses:", error);
    return NextResponse.json({ error: "Failed to fetch courses" }, { status: 500 });
  }
}

// POST /api/courses
export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let title: string, description: string, imageURL: string;

    if (contentType.includes("application/json")) {
      ({ title, description, imageURL } = await req.json());
    } else {
      const formData = await req.formData();
      title = formData.get("title") as string;
      description = formData.get("description") as string;
      imageURL = formData.get("imageURL") as string;
    }

    if (!title?.trim() || !description?.trim() || !imageURL?.trim()) {
      return NextResponse.json({ error: "Invalid input data" }, { status: 400 });
    }

    // TODO: replace with your real auth/session lookup
    const instructor = {
      id: "REPLACE_WITH_SESSION_USER_ID",
      name: "REPLACE_WITH_SESSION_USER_NAME",
      avatar: undefined as string | undefined,
    };

    await connectDB();

    const code = `${title.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase()}-${Date.now()
      .toString(36)
      .toUpperCase()}`;

    const course = await Course.create({
      title: title.trim(),
      description: description.trim(),
      image: imageURL.trim(),
      code,
      instructorId: instructor.id,
      instructorName: instructor.name,
      instructorAvatar: instructor.avatar,
      status: "Draft",
      lastUpdatedBy: "instructor",
    });

    return NextResponse.json(
      { message: "Course added successfully!", course: serialize(course.toObject()) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error adding course:", error);
    return NextResponse.json({ error: "Failed to add course" }, { status: 500 });
  }
}
