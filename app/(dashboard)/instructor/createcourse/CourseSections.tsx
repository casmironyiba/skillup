import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, ChevronDown, ChevronUp, Upload, File, Video, Link, Edit3, FileText, ClipboardList, X, Pause, Play, CheckCircle, AlertCircle, Image, Music } from 'lucide-react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebase-services/firebaseConfig';
import { IChapter, ILearningMaterial } from '@/types/course';


interface CourseSectionsProps {
  chapters: IChapter[];
  setChapters: (chapters: IChapter[]) => void;
  isEditMode?: boolean;
  courseData?: any;
}

const CourseSections: React.FC<CourseSectionsProps> = ({ 
  chapters, 
  setChapters, 
  isEditMode = false,
  courseData 
}) => {
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set());
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [initialized, setInitialized] = useState(false);
  const [activeUploads, setActiveUploads] = useState<Map<string, any>>(new Map());
  
  // Force re-render trigger for upload progress
  const [, forceUpdate] = useState({});
  const triggerRerender = useCallback(() => {
    forceUpdate({});
  }, []);

  // Initialize component with existing data in edit mode
  useEffect(() => {
    if (isEditMode && courseData && !initialized) {
      const chapterIds = new Set(chapters.map(chapter => chapter.id));
      const sectionIds = new Set(
        chapters.flatMap(chapter => 
          chapter.sections.map(section => section.id)
        )
      );
      
      setExpandedChapters(chapterIds);
      setExpandedSections(sectionIds);
      setInitialized(true);
    }
  }, [isEditMode, courseData, chapters, initialized]);

  // Generate unique IDs
  const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format upload speed
  const formatUploadSpeed = (bytesPerSecond: number): string => {
    if (bytesPerSecond < 1024) return `${Math.round(bytesPerSecond)} B/s`;
    if (bytesPerSecond < 1024 * 1024) return `${Math.round(bytesPerSecond / 1024)} KB/s`;
    return `${Math.round(bytesPerSecond / (1024 * 1024))} MB/s`;
  };

  // Estimate remaining time
  const estimateTimeRemaining = (
    bytesTransferred: number, 
    totalBytes: number, 
    speed: number
  ): string => {
    if (speed === 0) return 'Calculating...';
    const remainingBytes = totalBytes - bytesTransferred;
    const secondsRemaining = remainingBytes / speed;
    
    if (secondsRemaining < 60) return `${Math.round(secondsRemaining)}s`;
    if (secondsRemaining < 3600) return `${Math.round(secondsRemaining / 60)}m`;
    return `${Math.round(secondsRemaining / 3600)}h`;
  };

  // Format duration for display (duration is in seconds)
  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes < 60) {
      return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  // Fixed update function with immediate state update
  const updateLearningMaterial = useCallback((
    chapterId: string, 
    sectionId: string, 
    materialId: string, 
    updates: Partial<ILearningMaterial>
  ) => {
    setChapters((prevChapters) => {
      const newChapters = prevChapters.map((chapter:IChapter) => {
        if (chapter.id !== chapterId) return chapter;
        
        return {
          ...chapter,
          sections: chapter.sections.map(section => {
            if (section.id !== sectionId) return section;
            
            return {
              ...section,
              learningMaterials: section.learningMaterials.map(material =>
                material.id === materialId
                  ? { ...material, ...updates }
                  : material
              )
            };
          })
        };
      });
      
      // Force immediate re-render
      setTimeout(() => triggerRerender(), 0);
      return newChapters;
    });
  }, [triggerRerender,setChapters]);

  // Create thumbnail/preview for uploaded files - Fixed version
  const createFilePreview = useCallback(async (file: File): Promise<string | null> => {
    return new Promise((resolve) => {
      try {
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const result = e.target?.result as string;
            console.log('Image preview created');
            resolve(result);
          };
          reader.onerror = (error) => {
            console.error('Error reading image file:', error);
            resolve(null);
          };
          reader.readAsDataURL(file);
        } else if (file.type.startsWith('video/')) {
          const video = document.createElement('video');
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          video.addEventListener('loadedmetadata', () => {
            canvas.width = 320;
            canvas.height = Math.round((320 * video.videoHeight) / video.videoWidth);
            video.currentTime = Math.min(video.duration * 0.1, 5); // 10% into video or 5 seconds
          });
          
          video.addEventListener('seeked', () => {
            try {
              if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const dataURL = canvas.toDataURL('image/jpeg', 0.8);
                console.log('Video thumbnail created');
                resolve(dataURL);
              } else {
                resolve(null);
              }
            } catch (error) {
              console.error('Error creating video thumbnail:', error);
              resolve(null);
            }
          });
          
          video.addEventListener('error', (error) => {
            console.error('Error loading video for thumbnail:', error);
            resolve(null);
          });
          
          // Set timeout to prevent hanging
          setTimeout(() => {
            console.log('Video thumbnail timeout');
            resolve(null);
          }, 10000);
          
          video.src = URL.createObjectURL(file);
          video.load();
        } else {
          resolve(null);
        }
      } catch (error) {
        console.error('Error in createFilePreview:', error);
        resolve(null);
      }
    });
  }, []);

  // Render file preview/thumbnail component - Fixed version
  const renderFilePreview = useCallback((material: any) => {
    if (!material.url && !material.preview) return null;

    const fileType = material.fileType || '';
    
    if (fileType.startsWith('image/') || material.preview?.startsWith('data:image/')) {
      const imageUrl = material.preview || material.url;
      return (
        <div className="relative group">
          <img 
            src={imageUrl}
            alt={material.fileName || 'Image preview'}
            className="w-32 h-24 object-cover rounded-lg border border-slate-600/50 shadow-sm"
            onError={(e) => {
              console.error('Error loading image preview');
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center">
            {material.url && (
              <a
                href={material.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-blue-300 transition-colors"
                title="View full image"
              >
                <Image className="w-6 h-6" />
              </a>
            )}
          </div>
        </div>
      );
    }
    
    if (fileType.startsWith('video/')) {
      return (
        <div className="relative group">
          {material.preview ? (
            <div className="relative">
              <img 
                src={material.preview}
                alt={material.fileName || 'Video thumbnail'}
                className="w-32 h-24 object-cover rounded-lg border border-slate-600/50 shadow-sm"
                onError={(e) => {
                  console.error('Error loading video thumbnail');
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-black/30 rounded-lg flex items-center justify-center">
                <div className="bg-white/20 backdrop-blur-sm rounded-full p-2">
                  <Play className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center">
                {material.url && (
                  <a
                    href={material.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white hover:text-blue-300 transition-colors"
                    title="Watch video"
                  >
                    <Play className="w-8 h-8" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="w-32 h-24 bg-slate-700/50 border border-slate-600/50 rounded-lg flex items-center justify-center group-hover:bg-slate-600/50 transition-colors">
              {material.url && (
                <a
                  href={material.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 group-hover:text-white transition-colors"
                  title="Watch video"
                >
                  <Video className="w-8 h-8" />
                </a>
              )}
            </div>
          )}
        </div>
      );
    }
    
    // For documents and other files, show icon with file info
    if (fileType.includes('pdf')) {
      return (
        <div className="w-32 h-24 bg-red-500/10 border border-red-500/30 rounded-lg flex flex-col items-center justify-center group hover:bg-red-500/20 transition-colors relative">
          <FileText className="w-8 h-8 text-red-400 mb-1" />
          <span className="text-xs text-slate-400 text-center px-2 truncate w-full">PDF</span>
          {material.url && (
            <a
              href={material.url}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 opacity-0"
              title="View PDF"
            />
          )}
        </div>
      );
    }
    
    if (fileType.includes('document') || fileType.includes('word')) {
      return (
        <div className="w-32 h-24 bg-blue-500/10 border border-blue-500/30 rounded-lg flex flex-col items-center justify-center group hover:bg-blue-500/20 transition-colors relative">
          <FileText className="w-8 h-8 text-blue-400 mb-1" />
          <span className="text-xs text-slate-400 text-center px-2 truncate w-full">DOC</span>
          {material.url && (
            <a
              href={material.url}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 opacity-0"
              title="View document"
            />
          )}
        </div>
      );
    }
    
    if (fileType.includes('presentation') || fileType.includes('powerpoint')) {
      return (
        <div className="w-32 h-24 bg-orange-500/10 border border-orange-500/30 rounded-lg flex flex-col items-center justify-center group hover:bg-orange-500/20 transition-colors relative">
          <FileText className="w-8 h-8 text-orange-400 mb-1" />
          <span className="text-xs text-slate-400 text-center px-2 truncate w-full">PPT</span>
          {material.url && (
            <a
              href={material.url}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 opacity-0"
              title="View presentation"
            />
          )}
        </div>
      );
    }
    
    // Default file preview
    return (
      <div className="w-32 h-24 bg-slate-700/50 border border-slate-600/50 rounded-lg flex flex-col items-center justify-center group hover:bg-slate-600/50 transition-colors relative">
        <File className="w-8 h-8 text-slate-400 mb-1" />
        <span className="text-xs text-slate-400 text-center px-2 truncate w-full">FILE</span>
        {material.url && (
          <a
            href={material.url}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-0 opacity-0"
            title="View file"
          />
        )}
      </div>
    );
  }, []);

  // Chapter functions
  const addChapter = () => {
    const newChapter: IChapter = {
      id: generateId(),
      title: '',
      description: '',
      sections: [],
      order: chapters.length + 1,
    };
    setChapters([...chapters, newChapter]);
    setExpandedChapters(prev => new Set(prev).add(newChapter.id));
  };

  const updateChapter = (chapterId: string, field: keyof IChapter, value: any) => {
    setChapters(chapters.map(chapter => 
      chapter.id === chapterId 
        ? { ...chapter, [field]: value }
        : chapter
    ));
  };

  const deleteChapter = (chapterId: string) => {
    if (window.confirm('Are you sure you want to delete this chapter? This will also delete all sections and materials within it.')) {
      setChapters(chapters.filter(chapter => chapter.id !== chapterId));
      setExpandedChapters(prev => {
        const newSet = new Set(prev);
        newSet.delete(chapterId);
        return newSet;
      });
    }
  };

  const toggleChapterExpansion = (chapterId: string) => {
    setExpandedChapters(prev => {
      const newSet = new Set(prev);
      if (newSet.has(chapterId)) {
        newSet.delete(chapterId);
      } else {
        newSet.add(chapterId);
      }
      return newSet;
    });
  };

  // Section functions
  const addSection = (chapterId: string) => {
    const chapter = chapters.find(c => c.id === chapterId);
    if (!chapter) return;

    const newSection: ISection = {
      id: generateId(),
      title: '',
      description: '',
      learningMaterials: [],
      order: chapter.sections.length + 1,
    };

    const updatedSections = [...chapter.sections, newSection];
    updateChapter(chapterId, 'sections', updatedSections);
    setExpandedSections(prev => new Set(prev).add(newSection.id));
  };

  const updateSection = (chapterId: string, sectionId: string, field: keyof ISection, value: any) => {
    const chapter = chapters.find(c => c.id === chapterId);
    if (!chapter) return;

    const updatedSections = chapter.sections.map(section =>
      section.id === sectionId
        ? { ...section, [field]: value }
        : section
    );
    updateChapter(chapterId, 'sections', updatedSections);
  };

  const deleteSection = (chapterId: string, sectionId: string) => {
    if (window.confirm('Are you sure you want to delete this section? This will also delete all materials within it.')) {
      const chapter = chapters.find(c => c.id === chapterId);
      if (!chapter) return;

      const updatedSections = chapter.sections.filter(section => section.id !== sectionId);
      updateChapter(chapterId, 'sections', updatedSections);
      setExpandedSections(prev => {
        const newSet = new Set(prev);
        newSet.delete(sectionId);
        return newSet;
      });
    }
  };

  const toggleSectionExpansion = (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  // Learning Material functions
  const addLearningMaterial = (chapterId: string, sectionId: string, type: 'video' | 'document' | 'quiz' | 'assignment') => {
    const chapter = chapters.find(c => c.id === chapterId);
    if (!chapter) return;

    const section = chapter.sections.find(s => s.id === sectionId);
    if (!section) return;

    const newMaterial: ILearningMaterial = {
      id: generateId(),
      title: '',
      type,
      url: '',
      order: section.learningMaterials.length + 1,
    };

    const updatedMaterials = [...section.learningMaterials, newMaterial];
    updateSection(chapterId, sectionId, 'learningMaterials', updatedMaterials);
  };

  const deleteLearningMaterial = (chapterId: string, sectionId: string, materialId: string) => {
    if (window.confirm('Are you sure you want to delete this learning material?')) {
      const chapter = chapters.find(c => c.id === chapterId);
      if (!chapter) return;

      const section = chapter.sections.find(s => s.id === sectionId);
      if (!section) return;

      const updatedMaterials = section.learningMaterials.filter(material => material.id !== materialId);
      updateSection(chapterId, sectionId, 'learningMaterials', updatedMaterials);
    }
  };

  // Fixed file upload function with proper progress tracking
  const handleFileUpload = async (
    file: File,
    chapterId: string,
    sectionId: string,
    materialId: string,
    type: 'video' | 'document'
  ) => {
    try {
      console.log('Starting upload:', { file: file.name, size: file.size, type });
      
      // Generate preview immediately for visual feedback
      const preview = await createFilePreview(file);
      console.log('Preview created:', !!preview);
      
      // Initialize upload state with file info and preview
      const initialUpdates: Partial<ILearningMaterial> = {
        uploading: true,
        uploadProgress: 0,
        uploadStatus: 'initializing',
        uploadError: null,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        preview: preview || undefined
      };
      
      updateLearningMaterial(chapterId, sectionId, materialId, initialUpdates);

      // Create storage reference
      const fileExtension = file.name.split('.').pop();
      const fileName = `${Date.now()}-${materialId}.${fileExtension}`;
      const storagePath = `courses/${courseData?.id || 'new'}/chapters/${chapterId}/sections/${sectionId}/materials/${type}s/${fileName}`;
      const storageRef = ref(storage, storagePath);

      console.log('Storage path:', storagePath);

      // Update status to uploading
      updateLearningMaterial(chapterId, sectionId, materialId, { uploadStatus: 'uploading' });

      // Create upload task
      const uploadTask = uploadBytesResumable(storageRef, file);

      // Store upload task for potential cancellation
      setActiveUploads(prev => new Map(prev.set(materialId, uploadTask)));

      return new Promise((resolve, reject) => {
        let lastUpdateTime = Date.now();
        let lastBytesTransferred = 0;
        
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            const currentTime = Date.now();
            const timeDiff = (currentTime - lastUpdateTime) / 1000;
            
            console.log(`Upload progress: ${progress.toFixed(1)}%`, {
              bytesTransferred: snapshot.bytesTransferred,
              totalBytes: snapshot.totalBytes,
              state: snapshot.state
            });
            
            // Calculate upload speed
            const bytesDiff = snapshot.bytesTransferred - lastBytesTransferred;
            const speed = timeDiff > 0 ? bytesDiff / timeDiff : 0;
            
            // Clean percentage calculation
            const progressPercentage = Math.round(Math.min(100, Math.max(0, progress)));
            
            // Update progress immediately
            updateLearningMaterial(chapterId, sectionId, materialId, {
              uploadProgress: progressPercentage,
              uploadSpeed: speed,
              bytesTransferred: snapshot.bytesTransferred,
              totalBytes: snapshot.totalBytes,
              uploadStatus: snapshot.state === 'paused' ? 'paused' : 'uploading'
            });
            
            lastUpdateTime = currentTime;
            lastBytesTransferred = snapshot.bytesTransferred;
          },
          (error) => {
            console.error('Upload error:', error);
            
            // Remove from active uploads
            setActiveUploads(prev => {
              const newMap = new Map(prev);
              newMap.delete(materialId);
              return newMap;
            });
            
            // Handle specific Firebase errors
            let errorMessage = 'Upload failed. Please try again.';
            if (error.code === 'storage/unauthorized') {
              errorMessage = 'Unauthorized. Please check your permissions.';
            } else if (error.code === 'storage/canceled') {
              errorMessage = 'Upload was canceled.';
            } else if (error.code === 'storage/quota-exceeded') {
              errorMessage = 'Storage quota exceeded.';
            }
            
            updateLearningMaterial(chapterId, sectionId, materialId, {
              uploading: false,
              uploadProgress: 0,
              uploadStatus: 'error',
              uploadError: errorMessage
            });
            
            reject(new Error(errorMessage));
          },
          async () => {
            try {
              console.log('Upload completed, getting download URL...');
              updateLearningMaterial(chapterId, sectionId, materialId, { uploadStatus: 'processing' });
              
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
              console.log('Download URL obtained:', downloadURL);
              
              // Final updates
              updateLearningMaterial(chapterId, sectionId, materialId, {
                url: downloadURL,
                storagePath: storagePath,
                uploading: false,
                uploadProgress: 100,
                uploadStatus: 'completed',
                uploadedAt: new Date().toISOString(),
                uploadError: null
              });
              
              // Remove from active uploads
              setActiveUploads(prev => {
                const newMap = new Map(prev);
                newMap.delete(materialId);
                return newMap;
              });
              
              console.log('Upload process completed successfully');
              resolve(downloadURL);
            } catch (urlError) {
              console.error('Error getting download URL:', urlError);
              
              updateLearningMaterial(chapterId, sectionId, materialId, {
                uploading: false,
                uploadStatus: 'error',
                uploadError: 'Failed to get download URL'
              });
              
              setActiveUploads(prev => {
                const newMap = new Map(prev);
                newMap.delete(materialId);
                return newMap;
              });
              
              reject(new Error('Failed to get download URL'));
            }
          }
        );
      });
    } catch (error) {
      console.error('Upload initialization error:', error);
      updateLearningMaterial(chapterId, sectionId, materialId, {
        uploading: false,
        uploadStatus: 'error',
        uploadError: 'Failed to initialize upload'
      });
      throw error;
    }
  };

  // Cancel upload function
  const cancelUpload = (materialId: string, chapterId: string, sectionId: string) => {
    const uploadTask = activeUploads.get(materialId);
    if (uploadTask) {
      uploadTask.cancel();
      updateLearningMaterial(chapterId, sectionId, materialId, {
        uploading: false,
        uploadProgress: 0,
        uploadStatus: 'canceled'
      });
      
      setActiveUploads(prev => {
        const newMap = new Map(prev);
        newMap.delete(materialId);
        return newMap;
      });
    }
  };

  // Pause/Resume upload function
  const toggleUploadPause = (materialId: string, chapterId: string, sectionId: string) => {
    const uploadTask = activeUploads.get(materialId);
    if (uploadTask) {
      const material = chapters
        .find(c => c.id === chapterId)
        ?.sections.find(s => s.id === sectionId)
        ?.learningMaterials.find(m => m.id === materialId);
      
      if (material?.uploadStatus === 'paused') {
        uploadTask.resume();
        updateLearningMaterial(chapterId, sectionId, materialId, { uploadStatus: 'uploading' });
      } else {
        uploadTask.pause();
        updateLearningMaterial(chapterId, sectionId, materialId, { uploadStatus: 'paused' });
      }
    }
  };

  // Get material type icon and color
  const getMaterialIcon = (type: string) => {
    switch (type) {
      case 'video':
        return { icon: Video, color: 'text-green-400' };
      case 'document':
        return { icon: File, color: 'text-blue-400' };
      case 'quiz':
        return { icon: ClipboardList, color: 'text-orange-400' };
      case 'assignment':
        return { icon: FileText, color: 'text-purple-400' };
      default:
        return { icon: File, color: 'text-gray-400' };
    }
  };

  // Fixed upload progress component
  const renderUploadProgress = (material: any, chapterId: string, sectionId: string) => {
    if (!material.uploading && !material.uploadStatus) return null;

    const progress = Math.round(Number(material.uploadProgress) || 0);
    const status = material.uploadStatus || 'uploading';
    const speed = material.uploadSpeed || 0;
    const bytesTransferred = material.bytesTransferred || 0;
    const totalBytes = material.totalBytes || 0;

    const getStatusIcon = () => {
      switch (status) {
        case 'completed':
          return <CheckCircle className="w-5 h-5 text-green-500" />;
        case 'error':
          return <AlertCircle className="w-5 h-5 text-red-500" />;
        case 'paused':
          return <Pause className="w-5 h-5 text-yellow-500" />;
        case 'canceled':
          return <X className="w-5 h-5 text-gray-500" />;
        default:
          return (
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-500 border-t-transparent"></div>
          );
      }
    };

    const getStatusColor = () => {
      switch (status) {
        case 'completed':
          return 'border-green-500/50 bg-green-500/10';
        case 'error':
          return 'border-red-500/50 bg-red-500/10';
        case 'paused':
          return 'border-yellow-500/50 bg-yellow-500/10';
        case 'canceled':
          return 'border-gray-500/50 bg-gray-500/10';
        default:
          return 'border-blue-500/50 bg-blue-500/10';
      }
    };

    const getProgressBarColor = () => {
      switch (status) {
        case 'completed':
          return 'from-green-500 to-green-400';
        case 'error':
          return 'from-red-500 to-red-400';
        case 'paused':
          return 'from-yellow-500 to-yellow-400';
        case 'canceled':
          return 'from-gray-500 to-gray-400';
        default:
          return 'from-blue-500 to-blue-400';
      }
    };

    const getStatusText = () => {
      switch (status) {
        case 'initializing':
          return 'Preparing upload...';
        case 'uploading':
          return 'Uploading file...';
        case 'paused':
          return 'Upload paused';
        case 'processing':
          return 'Processing file...';
        case 'completed':
          return 'Upload complete!';
        case 'error':
          return 'Upload failed';
        case 'canceled':
          return 'Upload canceled';
        default:
          return 'Uploading...';
      }
    };

    return (
      <div className={`space-y-4 p-4 rounded-lg border-2 ${getStatusColor()} transition-all duration-300`}>
        {/* Header with file info and percentage */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1">
            {getStatusIcon()}
            <div className="flex flex-col flex-1">
              <span className="text-sm font-medium text-white">
                {getStatusText()}
              </span>
              <span className="text-xs text-slate-400 truncate">{material.fileName}</span>
            </div>
          </div>
          
          {/* Large prominent percentage display */}
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-2xl font-bold text-white font-mono bg-slate-800/50 px-3 py-1 rounded-lg border border-slate-600">
                {progress}%
              </div>
              {status === 'uploading' && speed > 0 && (
                <div className="text-xs text-slate-400 mt-1 text-center">
                  {formatUploadSpeed(speed)}
                </div>
              )}
            </div>
            
            {/* Control buttons */}
            <div className="flex items-center space-x-1">
              {status === 'uploading' && (
                <button
                  onClick={() => toggleUploadPause(material.id, chapterId, sectionId)}
                  className="p-2 text-slate-400 hover:text-white transition-colors rounded-lg hover:bg-white/10"
                  title="Pause upload"
                >
                  <Pause className="w-4 h-4" />
                </button>
              )}
              {status === 'paused' && (
                <button
                  onClick={() => toggleUploadPause(material.id, chapterId, sectionId)}
                  className="p-2 text-slate-400 hover:text-white transition-colors rounded-lg hover:bg-white/10"
                  title="Resume upload"
                >
                  <Play className="w-4 h-4" />
                </button>
              )}
              {(status === 'uploading' || status === 'paused') && (
                <button
                  onClick={() => cancelUpload(material.id, chapterId, sectionId)}
                  className="p-2 text-red-400 hover:text-red-300 transition-colors rounded-lg hover:bg-red-500/10"
                  title="Cancel upload"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
        
        {/* Enhanced Progress bar with larger height */}
        <div className="space-y-3">
          <div className="relative">
            <div className="w-full bg-slate-700/50 rounded-full h-6 overflow-hidden shadow-inner border border-slate-600/50">
              <div 
                className={`h-full bg-gradient-to-r ${getProgressBarColor()} transition-all duration-300 ease-out rounded-full shadow-sm relative overflow-hidden`}
                style={{ width: `${progress}%` }}
              >
                {/* Animated shimmer effect for active uploads */}
                {status === 'uploading' && (
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
                )}
                {/* Moving progress indicator */}
                {status === 'uploading' && progress > 0 && progress < 100 && (
                  <div className="absolute right-0 top-0 h-full w-1 bg-white/60 animate-pulse" />
                )}
              </div>
            </div>
            
            {/* Percentage display on progress bar */}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-sm font-bold text-white drop-shadow-lg">
                {progress}%
              </span>
            </div>
          </div>
          
          {/* Upload statistics */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            {totalBytes > 0 && (
              <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600/30">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Size:</span>
                  <span className="font-medium text-white">
                    {formatFileSize(bytesTransferred)} / {formatFileSize(totalBytes)}
                  </span>
                </div>
              </div>
            )}
            
            {speed > 0 && bytesTransferred < totalBytes && status === 'uploading' && (
              <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600/30">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">ETA:</span>
                  <span className="font-medium text-white">
                    {estimateTimeRemaining(bytesTransferred, totalBytes, speed)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {material.uploadError && (
          <div className="flex items-center space-x-2 text-red-400 text-sm bg-red-500/10 p-3 rounded-lg border border-red-500/20">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{material.uploadError}</span>
          </div>
        )}

        {status === 'completed' && (
          <div className="flex items-center space-x-2 text-green-400 text-sm bg-green-500/10 p-3 rounded-lg border border-green-500/20">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>File uploaded successfully! Ready to use.</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white flex items-center">
          {isEditMode && <Edit3 className="w-5 h-5 mr-2 text-blue-400" />}
          Course Structure
          {isEditMode && (
            <span className="ml-2 px-2 py-1 bg-blue-600/20 text-blue-300 text-xs rounded-full">
              Editing Mode
            </span>
          )}
        </h3>
        <button
          type="button"
          onClick={addChapter}
          className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Chapter
        </button>
      </div>

      {chapters.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          <div className="mb-4">
            <svg className="w-16 h-16 mx-auto opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-lg font-medium mb-2">
            {isEditMode ? 'No chapters found' : 'No chapters yet'}
          </p>
          <p className="text-sm">
            {isEditMode 
              ? 'This course doesn\'t have any chapters. Add your first chapter to get started.'
              : 'Add your first chapter to start building your course structure.'
            }
          </p>
        </div>
      )}

      {chapters.map((chapter, chapterIndex) => (
        <div key={chapter.id} className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
          {/* Chapter Header */}
          <div className="p-4 border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 flex-1">
                <button
                  type="button"
                  onClick={() => toggleChapterExpansion(chapter.id)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {expandedChapters.has(chapter.id) ? (
                    <ChevronUp className="w-5 h-5" />
                  ) : (
                    <ChevronDown className="w-5 h-5" />
                  )}
                </button>
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder={`Chapter ${chapterIndex + 1} Title`}
                    value={chapter.title}
                    onChange={(e) => updateChapter(chapter.id, 'title', e.target.value)}
                    className="w-full bg-transparent text-white placeholder:text-slate-400 text-lg font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/50 rounded px-2 py-1"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="px-3 py-1 bg-slate-700 text-slate-300 text-sm rounded-full">
                  {chapter.sections.length} sections
                </span>
                <span className="px-3 py-1 bg-slate-600 text-slate-300 text-sm rounded-full">
                  {chapter.sections.reduce((total, section) => total + section.learningMaterials.length, 0)} materials
                </span>
                <button
                  type="button"
                  onClick={() => deleteChapter(chapter.id)}
                  className="text-red-400 hover:text-red-300 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Chapter Content */}
          {expandedChapters.has(chapter.id) && (
            <div className="p-4 space-y-4">
              {/* Chapter Description */}
              <textarea
                placeholder="Chapter description (optional)"
                value={chapter.description || ''}
                onChange={(e) => updateChapter(chapter.id, 'description', e.target.value)}
                className="w-full bg-slate-700/50 text-white placeholder:text-slate-400 rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                rows={3}
              />

              {/* Sections */}
              <div className="space-y-3">
                {chapter.sections.map((section, sectionIndex) => (
                  <div key={section.id} className="bg-slate-700/30 border border-slate-600/50 rounded-lg">
                    {/* Section Header */}
                    <div className="p-3 border-b border-slate-600/50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleSectionExpansion(section.id)}
                            className="text-slate-400 hover:text-white transition-colors"
                          >
                            {expandedSections.has(section.id) ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                          <input
                            type="text"
                            placeholder={`Section ${sectionIndex + 1} Title`}
                            value={section.title}
                            onChange={(e) => updateSection(chapter.id, section.id, 'title', e.target.value)}
                            className="flex-1 bg-transparent text-white placeholder:text-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/50 rounded px-2 py-1"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-1 bg-slate-600 text-slate-300 text-xs rounded">
                            {section.learningMaterials.length} materials
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteSection(chapter.id, section.id)}
                            className="text-red-400 hover:text-red-300 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Section Content */}
                    {expandedSections.has(section.id) && (
                      <div className="p-3 space-y-3">
                        {/* Section Description */}
                        <textarea
                          placeholder="Section description (optional)"
                          value={section.description || ''}
                          onChange={(e) => updateSection(chapter.id, section.id, 'description', e.target.value)}
                          className="w-full bg-slate-600/50 text-white placeholder:text-slate-400 rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                          rows={2}
                        />

                        {/* Learning Materials */}
                        <div className="space-y-2">
                          {section.learningMaterials.map((material, materialIndex) => {
                            const { icon: Icon, color } = getMaterialIcon(material.type);
                            return (
                              <div key={material.id} className="bg-slate-600/30 border border-slate-500/50 rounded-lg p-3">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center space-x-2">
                                    <Icon className={`w-4 h-4 ${color}`} />
                                    <span className="text-xs bg-slate-500/50 px-2 py-1 rounded text-slate-300">
                                      {materialIndex + 1}
                                    </span>
                                    <input
                                      type="text"
                                      placeholder="Material title"
                                      value={material.title}
                                      onChange={(e) => updateLearningMaterial(chapter.id, section.id, material.id, { title: e.target.value })}
                                      className="bg-transparent text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500/50 rounded px-2 py-1"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => deleteLearningMaterial(chapter.id, section.id, material.id)}
                                    className="text-red-400 hover:text-red-300 transition-colors"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>

                                {/* Material Content */}
                                {(material.type === 'quiz' || material.type === 'assignment') ? (
                                  <div className="space-y-2">
                                    <textarea
                                      placeholder={`Enter ${material.type} content or instructions...`}
                                      value={material.content || ''}
                                      onChange={(e) => updateLearningMaterial(chapter.id, section.id, material.id, { content: e.target.value })}
                                      className="w-full bg-slate-500/50 text-white placeholder:text-slate-400 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none"
                                      rows={4}
                                    />
                                    <input
                                      type="url"
                                      placeholder="Optional external link (e.g., to quiz platform)"
                                      value={material.url || ''}
                                      onChange={(e) => updateLearningMaterial(chapter.id, section.id, material.id, { url: e.target.value })}
                                      className="w-full bg-slate-500/50 text-white placeholder:text-slate-400 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                    />
                                  </div>
                                ) : (material.type === 'video' || material.type === 'document') ? (
                                  <div className="space-y-3">
                                    {/* Show preview immediately when file is selected */}
                                    {material.preview && !material.uploading && (
                                      <div className="mb-3">
                                        <div className="text-sm text-slate-300 mb-2">Preview:</div>
                                        {renderFilePreview(material)}
                                      </div>
                                    )}
                                    
                                    {/* Upload Progress Display - Always show when upload is active */}
                                    {(material.uploading || material.uploadStatus) && renderUploadProgress(material, chapter.id, section.id)}
                                    
                                    {/* File Upload/Replace - only show when not uploading */}
                                    {!material.uploading && (
                                      <>
                                        <input
                                          type="file"
                                          accept={material.type === 'video' ? 'video/*' : '.pdf,.doc,.docx,.ppt,.pptx,.txt'}
                                          onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              try {
                                                console.log('File selected for upload:', file.name);
                                                await handleFileUpload(file, chapter.id, section.id, material.id, material.type as 'video' | 'document');
                                                if (!material.title) {
                                                  updateLearningMaterial(chapter.id, section.id, material.id, { title: file.name.split('.')[0] });
                                                }
                                              } catch (error: any) {
                                                console.error('Upload failed:', error);
                                                alert(`Upload failed: ${error.message}`);
                                              }
                                            }
                                          }}
                                          className="hidden"
                                          id={`file-${material.id}`}
                                        />
                                        <label
                                          htmlFor={`file-${material.id}`}
                                          className="flex items-center justify-center w-full p-4 border-2 border-dashed border-slate-500 rounded-lg cursor-pointer hover:border-slate-400 hover:bg-slate-500/10 transition-all duration-200"
                                        >
                                          {material.url && !material.uploading && material.uploadStatus !== 'error' ? (
                                            <div className="flex items-center space-x-3 text-green-400">
                                              <CheckCircle className="w-5 h-5" />
                                              <div className="text-center">
                                                <div className="font-medium">{material.fileName || 'File Uploaded'}</div>
                                                <div className="text-xs text-slate-400 mt-1">Click to replace file</div>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="flex items-center space-x-3 text-slate-400">
                                              <Upload className="w-5 h-5" />
                                              <div className="text-center">
                                                <div className="font-medium">Upload {material.type}</div>
                                                <div className="text-xs text-slate-500 mt-1">
                                                  {material.type === 'video' ? 'MP4, AVI, MOV supported' : 'PDF, DOC, DOCX, PPT, TXT supported'}
                                                </div>
                                              </div>
                                            </div>
                                          )}
                                        </label>
                                      </>
                                    )}

                                    {/* File Information with Preview - show when file exists and upload is complete */}
                                    {material.url && !material.uploading && material.uploadStatus === 'completed' && (
                                      <div className="space-y-4">
                                        {/* File Preview */}
                                        <div className="flex items-start space-x-4">
                                          {renderFilePreview(material)}
                                          <div className="flex-1 space-y-2">
                                            <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600/50">
                                              <div className="space-y-2 text-sm">
                                                <div className="flex items-center justify-between text-slate-300">
                                                  <div className="flex items-center space-x-2">
                                                    <File className="w-4 h-4" />
                                                    <span className="font-medium truncate max-w-xs">{material.fileName}</span>
                                                  </div>
                                                  <a
                                                    href={material.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center space-x-1 text-blue-400 hover:text-blue-300 underline transition-colors flex-shrink-0 ml-2"
                                                  >
                                                    <span>View</span>
                                                    <Link className="w-3 h-3" />
                                                  </a>
                                                </div>
                                                
                                                <div className="grid grid-cols-2 gap-4 text-xs text-slate-400">
                                                  {material.fileSize && (
                                                    <div className="flex justify-between">
                                                      <span>Size:</span>
                                                      <span className="font-mono">{formatFileSize(material.fileSize)}</span>
                                                    </div>
                                                  )}
                                                  {material.duration && (
                                                    <div className="flex justify-between">
                                                      <span>Duration:</span>
                                                      <span className="font-mono">{formatDuration(material.duration)}</span>
                                                    </div>
                                                  )}
                                                  {material.uploadedAt && (
                                                    <div className="flex justify-between col-span-2">
                                                      <span>Uploaded:</span>
                                                      <span className="font-mono">{new Date(material.uploadedAt).toLocaleDateString()}</span>
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}

                          {/* Add Learning Material Buttons */}
                          <div className="flex flex-wrap gap-2 pt-3">
                            <button
                              type="button"
                              onClick={() => addLearningMaterial(chapter.id, section.id, 'video')}
                              className="inline-flex items-center px-3 py-2 bg-green-600/20 text-green-400 border border-green-600/30 rounded-lg text-sm hover:bg-green-600/30 transition-colors"
                            >
                              <Video className="w-4 h-4 mr-1" />
                              Add Video
                            </button>
                            <button
                              type="button"
                              onClick={() => addLearningMaterial(chapter.id, section.id, 'document')}
                              className="inline-flex items-center px-3 py-2 bg-blue-600/20 text-blue-400 border border-blue-600/30 rounded-lg text-sm hover:bg-blue-600/30 transition-colors"
                            >
                              <File className="w-4 h-4 mr-1" />
                              Add Document
                            </button>
                            <button
                              type="button"
                              onClick={() => addLearningMaterial(chapter.id, section.id, 'quiz')}
                              className="inline-flex items-center px-3 py-2 bg-orange-600/20 text-orange-400 border border-orange-600/30 rounded-lg text-sm hover:bg-orange-600/30 transition-colors"
                            >
                              <ClipboardList className="w-4 h-4 mr-1" />
                              Add Quiz
                            </button>
                            <button
                              type="button"
                              onClick={() => addLearningMaterial(chapter.id, section.id, 'assignment')}
                              className="inline-flex items-center px-3 py-2 bg-purple-600/20 text-purple-400 border border-purple-600/30 rounded-lg text-sm hover:bg-purple-600/30 transition-colors"
                            >
                              <FileText className="w-4 h-4 mr-1" />
                              Add Assignment
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Add Section Button */}
                <button
                  type="button"
                  onClick={() => addSection(chapter.id)}
                  className="w-full p-4 border-2 border-dashed border-slate-600 text-slate-400 hover:border-slate-500 hover:text-slate-300 hover:bg-slate-700/20 transition-all duration-200 rounded-lg"
                >
                  <Plus className="w-5 h-5 mx-auto mb-1" />
                  Add Section
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default CourseSections;


