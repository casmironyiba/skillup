interface IChapterProgress {
  chapterId: string
  completed: boolean
  progress: number // 0-100
  timeSpent?: number // in minutes
  lastAccessed?: string
  completedAt?: string
  quiz_scores?: Record<string, number>
}

