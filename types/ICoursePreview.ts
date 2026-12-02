interface ICoursePreview {
  type: 'video' | 'document';
  title: string;
  url: string; // Publicly accessible preview link
  duration?: number; // in seconds
}

