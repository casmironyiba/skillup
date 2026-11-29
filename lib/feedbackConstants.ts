export const FEEDBACK_CATEGORIES = ['course_content', 'teaching_style', 'assignments', 'general', 'issue'] as const
export const FEEDBACK_SENTIMENTS = ['positive', 'neutral', 'negative'] as const
export const FEEDBACK_STATUSES = ['submitted', 'reviewed', 'responded'] as const

export type FeedbackCategoryId = (typeof FEEDBACK_CATEGORIES)[number]
export type FeedbackSentiment = (typeof FEEDBACK_SENTIMENTS)[number]
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number]

export const FEEDBACK_LIMITS = { minSubject: 3, subject: 150, minMessage: 10, message: 5000 } as const
