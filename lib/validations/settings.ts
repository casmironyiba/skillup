import { z } from 'zod'

export const settingsSchema = z.object({
  // Notifications
  courseNotifications: z.boolean(),
  emailAlerts: z.boolean(),
  smsAlerts: z.boolean(),
  pushNotifications: z.boolean(),
  weekendNotifications: z.boolean(),
  notificationFrequency: z.enum(['immediate', 'hourly', 'daily', 'weekly']),

  // Privacy
  showEmail: z.boolean(),
  showPhone: z.boolean(),
  dataCollection: z.boolean(),
  analyticsOptIn: z.boolean(),

  // Appearance
  theme: z.enum(['light', 'dark', 'auto']),
  fontSize: z.enum(['small', 'medium', 'large']),
  language: z.enum(['en', 'es', 'fr', 'de', 'zh', 'ja', 'ko']),
  compactMode: z.boolean(),

  // Teaching
  defaultGradingScale: z.enum(['percentage', 'letter', 'points', 'rubric']),
  autoSaveInterval: z.number().min(1).max(30),
  showStudentPhotos: z.boolean(),
  enableVoiceCommands: z.boolean(),
})

export type SettingsValues = z.infer<typeof settingsSchema>

/** Used for anything a user hasn't saved yet. */
export const DEFAULT_SETTINGS: SettingsValues = {
  courseNotifications: true,
  emailAlerts: false,
  smsAlerts: false,
  pushNotifications: true,
  weekendNotifications: false,
  notificationFrequency: 'daily',
  showEmail: false,
  showPhone: false,
  dataCollection: true,
  analyticsOptIn: false,
  theme: 'light',
  fontSize: 'medium',
  language: 'en',
  compactMode: false,
  defaultGradingScale: 'percentage',
  autoSaveInterval: 5,
  showStudentPhotos: true,
  enableVoiceCommands: false,
}
