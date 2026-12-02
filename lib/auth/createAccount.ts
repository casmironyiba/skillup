import crypto from "crypto";
import bcrypt from "bcryptjs";
import  connectDB  from "@/lib/connectDB";
import User from "@/models/User";
import { userFormSchema } from "@/lib/schemas";
import { sendVerificationEmail } from "@/lib/email";

export const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

export type SignupResult =
  | { success: true; message: string; status: 201; user: any }
  | { success: false; message: string; status: number };

export async function createAccount(
  input: unknown,
  userType: "admin" | "student" | "instructor"
): Promise<SignupResult> {
  const parsed = userFormSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0].message, status: 400 };
  }

  const { name, username, password } = parsed.data;
  const email = parsed.data.email.toLowerCase().trim();

  await connectDB();

  if (await User.exists({ email })) return { success: false, message: "Email already exists.", status: 409 };
  if (await User.exists({ username })) return { success: false, message: "Username already taken.", status: 409 };

  const token = crypto.randomBytes(32).toString("hex");

  let user;
  try {
    user = await User.create({
      name,
      username,
      email,
      password: await bcrypt.hash(password, 10),
      userType,
      isActive: true,
      isEmailVerified: false,
      verifyToken: token,
      verifyTokenExpiry: new Date(Date.now() + VERIFY_TTL_MS),
      verifyTokenSentAt: new Date(),
    });
  } catch (error: any) {
    // two sign-ups racing past the checks above: the unique indexes catch it
    if (error?.code === 11000) {
      return { success: false, message: "Email or username already exists.", status: 409 };
    }
    throw error;
  }

  // If sending fails the account still exists; the user can use "resend" on /emailverify
  await sendVerificationEmail(email, name ?? "", token);

  return {
    success: true,
    status: 201,
    message: "Signup successful. Please check your email to verify your account.",
    user,
  };
}
