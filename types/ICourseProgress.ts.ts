interface CourseProgress {
  userId: string;
  courseId: string;
  currentSection: string;
  completedSections: string[];
  totalProgress: number;
  lastWatchedAt: string;
  currentVideoTime: number;
  currentVideoUrl: string;
  sectionProgress: { [sectionId: string]: { completed: boolean; watchTime: number; lastWatched: string } };
}

