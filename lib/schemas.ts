import * as z from "zod";

// Course Editor Schemas
export const courseSchema = z.object({
  courseTitle: z.string().min(1, "Title is required"),
  courseDescription: z.string().min(1, "Description is required"),
  courseCategory: z.string().min(1, "Category is required"),
  coursePrice: z.string(),
  courseStatus: z.boolean(),
});

export type CourseFormData = z.infer<typeof courseSchema>;

// Chapter Schemas
// Guest Checkout Schema
// Chapter Schemas
export const chapterSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
});

export type ChapterFormData = z.infer<typeof chapterSchema>;

// Section Schemas
export const sectionSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
});

export type SectionFormData = z.infer<typeof sectionSchema>;

// Lesson Schemas (a lesson is an ILearningMaterial inside a section)
export const lessonSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  type: z.enum(["video", "document", "quiz", "assignment"]),
  content: z.string().optional(),
  video: z.union([z.string(), z.instanceof(File)]).optional(),
  duration: z.number().min(0).optional(),
  freePreview: z.boolean().optional(),
});

export type LessonFormData = z.infer<typeof lessonSchema>;
export const guestSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export type GuestFormData = z.infer<typeof guestSchema>;

// Notification Settings Schema
export const notificationSettingsSchema = z.object({
  courseNotifications: z.boolean(),
  emailAlerts: z.boolean(),
  smsAlerts: z.boolean(),
  notificationFrequency: z.enum(["immediate", "daily", "weekly"]),
});

export type NotificationSettingsFormData = z.infer<
  typeof notificationSettingsSchema
>;

export const userFormSchema = z.object({
  name: z.string().min(2, 'Name is too short'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(15, 'Username must not exceed 15 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export type UserFormData = z.infer<typeof userFormSchema>

export const userFormSchemaFromAdmin = z.object({
  name: z.string().min(2, 'Name is too short'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(15, 'Username must not exceed 15 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  userType: z.string()
})

