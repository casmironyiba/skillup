// FILE: app/api/auth/signup/route.ts
// POST /api/auth/signup: create a student or instructor account, send the verification email, start a session

import { NextRequest, NextResponse } from "next/server";
import { createAccount } from "@/lib/auth/createAccount";
import { createSession } from "@/lib/auth/session";
import { toSafeUser } from "@/lib/auth/sanitize";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // admins are never created from the public route
    const userType = body?.userType === "instructor" ? "instructor" : "student";

    const result = await createAccount(body, userType);
    if (!result.success) {
      return NextResponse.json({ success: false, message: result.message, error: result.message }, { status: result.status });
    }

    // Signed in but unverified: AuthContext only lets them reach /emailverify
    await createSession(String(result.user._id), userType);

    return NextResponse.json(
      { success: true, message: result.message, user: toSafeUser(result.user) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Sign up error:", error);
    return NextResponse.json({ success: false, message: "Failed to sign up", error: "Failed to sign up" }, { status: 500 });
  }
}
