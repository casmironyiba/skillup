import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

// Read lazily so a missing JWT_SECRET throws a clear error. Encoding `undefined`
// would silently sign every token with the string "undefined".
const getSecret = () => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not set");
  return new TextEncoder().encode(value);
};

export async function signSessionToken(userId: string, role: string) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

export async function verifySessionToken(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    const role = payload.role as string | undefined;
    if (!payload.sub || !role) return null; // old tokens without a role count as signed out
    return { userId: payload.sub, role };
  } catch {
    return null; // expired, tampered, or signed with a different secret
  }
}

