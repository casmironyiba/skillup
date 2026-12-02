// FILE: app/api/auth/verify-email/route.ts
// GET /api/auth/verify-email?token=...: the link in the verification email; marks the account verified

import { NextRequest, NextResponse } from "next/server";
import  connectDB  from "@/lib/connectDB";
import User from "@/models/User";

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return NextResponse.redirect(new URL("/signin", req.url));

  await connectDB();
  const user = await User.findOne({
    verifyToken: token,
    verifyTokenExpiry: { $gt: new Date() },
  }).select("+verifyToken +verifyTokenExpiry");

  if (user) {
    user.isEmailVerified = true;
    user.verifyToken = undefined;
    user.verifyTokenExpiry = undefined;
    await user.save();
  }
  return NextResponse.redirect(new URL("/signin?verified=true", req.url));
}

