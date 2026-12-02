interface ILearningMaterial {
  id: string;
  title: string;
  type: 'video' | 'document' | 'quiz' | 'assignment';
  url?: string;
  content?: string;
  order: number;
  duration?: number;
  fileSize?: number;
  fileName?: string;
  fileType?: string;
  storagePath?: string;
  uploading?: boolean;
  uploadProgress?: number;
  uploadStatus?: string;
  uploadError?: string | null;
  uploadSpeed?: number;
  bytesTransferred?: number;
  totalBytes?: number;
  uploadedAt?: string;
  preview?: string; // New field for thumbnails/previews
}

