// FILE: app/api/auth/google/route.ts
// POST /api/auth/google: sign in or sign up with Google, start a session

import { NextRequest, NextResponse } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import  connectDB  from "@/lib/connectDB";
import User from "@/models/User";
import { createSession } from "@/lib/auth/session";
import { toSafeUser } from "@/lib/auth/sanitize";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export async function POST(req: NextRequest) {
  try {
    if (!CLIENT_ID || !CLIENT_SECRET) {
      return NextResponse.json({ error: "Google sign-in is not configured" }, { status: 500 });
    }

    const { code } = await req.json();
    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Missing code" }, { status: 400 });
    }

    // 1. Exchange the code for tokens, directly with Google
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: "postmessage", // required value for the popup code flow
        grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.id_token) {
      return NextResponse.json({ error: "Google sign-in failed" }, { status: 401 });
    }

    // 2. Verify the ID token (signature, issuer, audience, expiry)
    const { payload } = await jwtVerify(tokens.id_token, GOOGLE_JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: CLIENT_ID,
    });

    const email = String(payload.email ?? "").toLowerCase();
    if (!email || payload.email_verified !== true) {
      return NextResponse.json({ error: "Your Google email is not verified" }, { status: 401 });
    }

    // 3. Find or create the user
    await connectDB();
    let user = await User.findOne({ email });

    if (user) {
      // Google has proven they own this email
      if (!user.isEmailVerified) user.isEmailVerified = true;
      if (!user.photoURL && payload.picture) user.photoURL = payload.picture as string;
      user.lastLoggedIn = new Date();
      user.hasSignedIn = true;
      await user.save();
    } else {
      user = await User.create({
        email,
        name: (payload.name as string) || email.split("@")[0],
        photoURL: (payload.picture as string) || undefined,
        isActive: true,
        isEmailVerified: true,
        hasSignedIn: true,
        lastLoggedIn: new Date(),
        userType: "student", // Google can't tell us the role
      });
    }

    await createSession(String(user._id), user.userType);
    return NextResponse.json({ user: toSafeUser(user) });
  } catch (error) {
    console.error("Google sign in error:", error);
    return NextResponse.json({ error: "Google sign-in failed" }, { status: 500 });
  }
}

