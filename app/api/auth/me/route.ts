// app/api/auth/me/route.ts
import { NextResponse } from "next/server";
import  connectDB  from "@/lib/connectDB";
import User from "@/models/User";
import { getSessionUserId, destroySession } from "@/lib/auth/session";
import { toSafeUser } from "@/lib/auth/sanitize";

export async function GET() {
  const id = await getSessionUserId();
  if (!id) return NextResponse.json({ user: null }, { status: 401 });

  await connectDB();
  const user = await User.findById(id).lean();
  if (!user) {
    await destroySession();
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user: toSafeUser(user) });
}
