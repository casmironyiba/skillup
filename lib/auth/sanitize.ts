import { serialize } from "@/lib/serialize";

// Strips secrets and shapes a user for the browser.
export function toSafeUser(doc: any) {
  const raw = typeof doc.toObject === "function" ? doc.toObject({ flattenMaps: true }) : doc;
  const { password, verifyToken, verifyTokenExpiry, verifyTokenSentAt, stripeCustomerId, ...safe } = raw;

  // AuthContext and the frontend types still read publicMetadata.userType, so expose it here
  return serialize({ ...safe, publicMetadata: { userType: safe.userType, bio: safe.bio } });
}


