import { NextResponse } from "next/server";
import  connectDB  from "@/lib/connectDB";
import User from "@/models/User";
import { getSessionUserId } from "@/lib/auth/session";

export type Role = "student" | "instructor" | "admin";
export type AuthCtx = { id: string; role: Role; name: string };

export const fail = (status: number, message: string) =>
  NextResponse.json({ success: false, message, error: message }, { status });

export async function requireUser(roles?: Role[]): Promise<AuthCtx | NextResponse> {
  const id = await getSessionUserId();
  if (!id) return fail(401, "Unauthorized");

  await connectDB();
  const user: any = await User.findById(id).select("name isActive userType").lean();
  if (!user) return fail(401, "Unauthorized");

  const role = user.userType as Role;
  if (role !== "admin" && user.isActive !== true) return fail(403, "Account inactive");
  if (roles && !roles.includes(role)) return fail(403, "Forbidden");

  return { id, role, name: user.name || "Unknown" };
}
