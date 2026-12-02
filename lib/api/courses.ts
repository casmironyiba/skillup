import { ICourse } from "@/types/user";

// lib/api/courses.ts
const BASE = process.env.NEXT_PUBLIC_APP_URL ?? ""; // needed for server-side fetch

async function get<T>(url: string): Promise<T> {
  const res = await fetch(`${BASE}${url}`, { cache: "no-store" });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Request failed");
  return res.json();
}
export const getCourses = (opts: { category?: string; instructorId?: string; status?: string[] } = {}) => {
  const p = new URLSearchParams()
  if (opts.category) p.set('category', opts.category)
  if (opts.instructorId) p.set('instructorId', opts.instructorId)
  if (opts.status?.length) p.set('status', opts.status.join(','))
  const qs = p.toString()
  return get<{ courses: ICourse[] }>(`/api/courses${qs ? `?${qs}` : ''}`).then((r) => r.courses)
}

export async function getCourseById(courseId: string, signal?: AbortSignal): Promise<ICourse | null> {
  const res = await fetch(`${BASE}/api/courses/${courseId}`, { cache: 'no-store', signal })

  if (res.status === 404) return null // course doesn't exist

  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(json?.error ?? 'Failed to fetch course')

  return json.course
}

export const getUserCourses = (instructorId: string) =>
  get<{ courses: ICourse[] }>(`/api/courses?instructorId=${instructorId}`).then((r) => r.courses);

// export const getCourseById = (courseId: string) =>
  // get<{ course: ICourse }>(`/api/courses/${courseId}`).then((r) => r.course).catch(() => null);

export const getUserEnrolledCourses = (userId: string) =>
  get<{ courses: ICourse[] }>(`/api/users/${userId}/enrolled-courses`).then((r) => r.courses).catch(() => []);
