import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import connectDB from "@/lib/connectDB";
import User from "@/models/User"; // adjust to your user model path
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  signSessionToken,
  verifySessionToken,
} from "./token";

export interface SessionUser {
  id: string;
  email?: string;
  name?: string;
  userType?: string;
}

/** Call from your login/register route (or a server action) after the password check. */
export async function createSession(userId: string, role: string) {
  (await cookies()).set(SESSION_COOKIE, await signSessionToken(userId, role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** Call from your logout route. */
export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Id of the signed-in user, or null. Cheap: verifies the token only, no database call. */
export async function getSessionUserId(req?: NextRequest): Promise<string | null> {
  const session = await readSession(req);
  return session?.userId ?? null;
}

/** Loads the user's current details from the database. */
export async function getUserSessionById(
  userId: string,
  fallbackRole?: string
): Promise<SessionUser | null> {
  await connectDB();
  const user: any = await User.findById(userId).select("name displayName email role userType").lean();
  if (!user) return null; // account was deleted after the token was issued

  return {
    id: String(user._id),
    email: user.email,
    name: user.name ?? user.displayName,
    userType: user.role ?? user.userType ?? fallbackRole,
  };
}

/** Signed-in user (verified token + fresh database record), or null. */
export async function getSessionUser(req?: NextRequest): Promise<SessionUser | null> {
  const session = await readSession(req);
  if (!session) return null;
  return getUserSessionById(session.userId, session.role);
}

async function readSession(req?: NextRequest) {
  const bearer = req?.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const token = req
    ? req.cookies.get(SESSION_COOKIE)?.value ?? bearer
    : (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

