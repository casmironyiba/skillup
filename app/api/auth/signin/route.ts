// FILE: app/api/auth/signin/route.ts
// POST /api/auth/signin: sign in with email and password, start a session

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import  connectDB  from "@/lib/connectDB";
import User from "@/models/User";
import { createSession } from "@/lib/auth/session";
import { toSafeUser } from "@/lib/auth/sanitize";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");

    // same message for every failure, so emails can't be enumerated
    // (accounts created with Google have no password)
    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    // Inactive users still get a session so they can reach /inactive; the app routes them there
    user.lastLoggedIn = new Date();
    user.hasSignedIn = true;
    await user.save();
    await createSession(String(user._id), user.userType);

    return NextResponse.json({ user: toSafeUser(user) });
  } catch (error) {
    console.error("Sign in error:", error);
    return NextResponse.json({ error: "Failed to sign in" }, { status: 500 });
  }
}

