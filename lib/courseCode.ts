export const COURSE_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{1,19}$/
export const COURSE_CODE_HINT = '2–20 characters: letters, numbers, hyphens or underscores (e.g. WEB101)'
export const normalizeCourseCode = (value: string) => value.trim().toUpperCase()
