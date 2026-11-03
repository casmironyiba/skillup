import { IChapterProgress } from "./user"

export interface IUserProgress {
  chapters: IChapterProgress[]
  courseId?: string
  userId?: string
  lastUpdated?: string
  totalTimeSpent?: number // in minutes
  overallProgress?: number // 0-100
  certificateIssued?: boolean
  completedAt?: string
}

