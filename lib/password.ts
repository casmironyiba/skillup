// lib/password.ts
import bcrypt from 'bcryptjs'

export const MIN_PASSWORD = 8
export const MAX_PASSWORD = 128

// IMPORTANT: this must produce the same kind of hash your sign-in compares against.
// bcryptjs is compatible with bcrypt. If your sign-in uses another library (argon2, scrypt...), change these two lines.
export const hashPassword = (plain: string) => bcrypt.hash(plain, 12)
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash)
