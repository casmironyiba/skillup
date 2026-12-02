// lib/serialize.ts
import { Types } from "mongoose";

export function serialize<T = any>(value: any): T {
  if (value instanceof Types.ObjectId) return value.toString() as any;
  if (value instanceof Date) return value.toISOString() as any;
  if (Array.isArray(value)) return value.map(serialize) as any;
  if (value && typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "__v") continue;
      out[k === "_id" ? "id" : k] = serialize(v);
    }
    return out as T;
  }
  return value;
}
