'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { storage, db } from '@/lib/firebase-services/firebaseConfig'; // Your Firebase config
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { doc, updateDoc } from 'firebase/firestore';
import { IChapter, ILearningMaterial, ISection } from '@/types/course';


interface CourseSectionsProps {
  chapters?: IChapter[];
  setChapters: (chapters: IChapter[]) => void;
  courseId: string; // Required for Firebase storage path
}

const EditCourseSections = ({ chapters = [], setChapters, courseId }: CourseSectionsProps) => {
  const [expandedChapter, setExpandedChapter] = useState<string | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const safeChapters = chapters || [];

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Handle file upload with Firebase integration
  const handleFileUpload = async (
    chapterId: string,
    sectionId: string,
    materialId: string,
    file: File
  ) => {
    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const fileExtension = file.name.split('.').pop();
    const uniqueFileName = `${timestamp}-${randomString}.${fileExtension}`;
    const storagePath = `courses/${courseId}/chapters/${chapterId}/sections/${sectionId}/materials/${uniqueFileName}`;
    
    // Create storage reference
    const storageRef = ref(storage, storagePath);

    // Set initial uploading state
    const updateChapters = (updater: (chapters: IChapter[]) => IChapter[]) => {
      setChapters(prevChapters => updater(prevChapters));
    };

    updateChapters(chapters =>
      chapters.map(chapter =>
        chapter.id === chapterId
          ? {
              ...chapter,
              sections: chapter.sections.map(section =>
                section.id === sectionId
                  ? {
                      ...section,
                      learningMaterials: section.learningMaterials.map(material =>
                        material.id === materialId
                          ? {
                              ...material,
                              fileName: file.name,
                              fileSize: file.size,
                              fileType: file.type,
                              uploading: true,
                              uploadProgress: 0,
                              storagePath
                            }
                          : material
                      )
                    }
                  : section
              )
            }
          : chapter
      )
    );

    try {
      // Create upload task
      const uploadTask = uploadBytesResumable(storageRef, file);

      // Monitor upload progress
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          console.log('Upload is ' + progress + '% done');
          
          // Update progress in real-time
          updateChapters(chapters =>
            chapters.map(chapter =>
              chapter.id === chapterId
                ? {
                    ...chapter,
                    sections: chapter.sections.map(section =>
                      section.id === sectionId
                        ? {
                            ...section,
                            learningMaterials: section.learningMaterials.map(material =>
                              material.id === materialId
                                ? { ...material, uploadProgress: progress }
                                : material
                            )
                          }
                        : section
                    )
                  }
                : chapter
            )
          );
        },
        (error) => {
          console.error('Upload error:', error);
          
          // Reset material state on error
          updateChapters(chapters =>
            chapters.map(chapter =>
              chapter.id === chapterId
                ? {
                    ...chapter,
                    sections: chapter.sections.map(section =>
                      section.id === sectionId
                        ? {
                            ...section,
                            learningMaterials: section.learningMaterials.map(material =>
                              material.id === materialId
                                ? {
                                    ...material,
                                    fileName: undefined,
                                    fileSize: undefined,
                                    fileType: undefined,
                                    url: undefined,
                                    uploading: false,
                                    uploadProgress: 0,
                                    storagePath: undefined
                                  }
                                : material
                            )
                          }
                        : section
                    )
                  }
                : chapter
            )
          );
          
          alert(`Upload failed: ${error.message}`);
        },
        async () => {
          try {
            // Get download URL
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            console.log('File available at', downloadURL);
            
            // Update with Firebase URL
            updateChapters(chapters =>
              chapters.map(chapter =>
                chapter.id === chapterId
                  ? {
                      ...chapter,
                      sections: chapter.sections.map(section =>
                        section.id === sectionId
                          ? {
                              ...section,
                              learningMaterials: section.learningMaterials.map(material =>
                                material.id === materialId
                                  ? {
                                      ...material,
                                      url: downloadURL, // Firebase Storage URL
                                      uploading: false,
                                      uploadProgress: 100
                                    }
                                  : material
                              )
                            }
                          : section
                      )
                    }
                  : chapter
              )
            );

            // Optional: Save to Firestore
            if (db && courseId) {
              try {
                const courseRef = doc(db, 'courses', courseId);
                const updatedChapters = safeChapters.map(chapter =>
                  chapter.id === chapterId
                    ? {
                        ...chapter,
                        sections: chapter.sections.map(section =>
                          section.id === sectionId
                            ? {
                                ...section,
                                learningMaterials: section.learningMaterials.map(material =>
                                  material.id === materialId
                                    ? {
                                        ...material,
                                        url: downloadURL,
                                        uploading: false,
                                        uploadProgress: 100
                                      }
                                    : material
                                )
                              }
                            : section
                        )
                      }
                    : chapter
                );
                
                await updateDoc(courseRef, {
                  chapters: updatedChapters,
                  updatedAt: new Date()
                });
                
                console.log('Course data updated in Firestore');
              } catch (firestoreError) {
                console.error('Failed to save to Firestore:', firestoreError);
                // Continue anyway since file upload succeeded
              }
            }
            
          } catch (urlError) {
            console.error('Failed to get download URL:', urlError);
            alert('Upload completed but failed to get file URL. Please try again.');
          }
        }
      );
      
    } catch (error) {
      console.error('Failed to start upload:', error);
      
      // Reset material state on error
      updateChapters(chapters =>
        chapters.map(chapter =>
          chapter.id === chapterId
            ? {
                ...chapter,
                sections: chapter.sections.map(section =>
                  section.id === sectionId
                    ? {
                        ...section,
                        learningMaterials: section.learningMaterials.map(material =>
                          material.id === materialId
                            ? {
                                ...material,
                                fileName: undefined,
                                fileSize: undefined,
                                fileType: undefined,
                                url: undefined,
                                uploading: false,
                                uploadProgress: 0,
                                storagePath: undefined
                              }
                            : material
                        )
                      }
                    : section
                )
              }
            : chapter
        )
      );
      
      alert(`Failed to start upload: ${error}`);
    }
  };

  // Remove file from Firebase Storage
  const removeFile = async (chapterId: string, sectionId: string, materialId: string) => {
    // Find the material to get storage path
    const material = safeChapters
      .find(c => c.id === chapterId)
      ?.sections.find(s => s.id === sectionId)
      ?.learningMaterials.find(m => m.id === materialId);

    // Delete from Firebase Storage if path exists
    if (material?.storagePath) {
      try {
        const storageRef = ref(storage, material.storagePath);
        await deleteObject(storageRef);
        console.log('File deleted from Firebase Storage:', material.storagePath);
      } catch (error) {
        console.error('Failed to delete file from storage:', error);
        // Continue with UI update even if storage deletion fails
      }
    }

    // Update UI state
    const updatedChapters = safeChapters.map(chapter =>
      chapter.id === chapterId
        ? {
            ...chapter,
            sections: chapter.sections.map(section =>
              section.id === sectionId
                ? {
                    ...section,
                    learningMaterials: section.learningMaterials.map(material =>
                      material.id === materialId
                        ? {
                            ...material,
                            fileName: undefined,
                            fileSize: undefined,
                            fileType: undefined,
                            url: undefined,
                            uploading: false,
                            uploadProgress: 0,
                            storagePath: undefined
                          }
                        : material
                    )
                  }
                : section
            )
          }
        : chapter
    );

    setChapters(updatedChapters);

    // Update Firestore if enabled
    if (db && courseId) {
      try {
        const courseRef = doc(db, 'courses', courseId);
        await updateDoc(courseRef, {
          chapters: updatedChapters,
          updatedAt: new Date()
        });
        console.log('Course data updated in Firestore after file removal');
      } catch (firestoreError) {
        console.error('Failed to update Firestore after file removal:', firestoreError);
      }
    }
  };

  // Add new chapter
  const addChapter = () => {
    const newChapter: IChapter = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: `Chapter ${safeChapters.length + 1}`,
      description: '',
      sections: [],
      order: safeChapters.length + 1,
    };
    setChapters([...safeChapters, newChapter]);
    setExpandedChapter(newChapter.id);
  };

  // Update chapter
  const updateChapter = (chapterId: string, field: string, value: string) => {
    setChapters(
      safeChapters.map(chapter =>
        chapter.id === chapterId
          ? { ...chapter, [field]: value }
          : chapter
      )
    );
  };

  // Delete chapter
  const deleteChapter = (chapterId: string) => {
    if (confirm('Are you sure you want to delete this chapter? All sections and content will be lost.')) {
      setChapters(safeChapters.filter(chapter => chapter.id !== chapterId));
      setExpandedChapter(null);
    }
  };

  // Move chapter up/down
  const moveChapter = (chapterId: string, direction: 'up' | 'down') => {
    const currentIndex = safeChapters.findIndex(ch => ch.id === chapterId);
    if (
      (direction === 'up' && currentIndex === 0) ||
      (direction === 'down' && currentIndex === safeChapters.length - 1)
    ) return;

    const newChapters = [...safeChapters];
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    [newChapters[currentIndex], newChapters[targetIndex]] = 
    [newChapters[targetIndex], newChapters[currentIndex]];
    
    newChapters.forEach((chapter, index) => {
      chapter.order = index + 1;
    });
    
    setChapters(newChapters);
  };

  // Add section to chapter
  const addSection = (chapterId: string) => {
    const chapter = safeChapters.find(ch => ch.id === chapterId);
    if (!chapter) return;

    const newSection: ISection = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: `Section ${chapter.sections.length + 1}`,
      description: '',
      learningMaterials: [],
      order: chapter.sections.length + 1,
    };

    setChapters(
      safeChapters.map(chapter =>
        chapter.id === chapterId
          ? {
              ...chapter,
              sections: [...chapter.sections, newSection]
            }
          : chapter
      )
    );
    setExpandedSection(newSection.id);
  };

  // Update section
  const updateSection = (chapterId: string, sectionId: string, field: string, value: string) => {
    setChapters(
      safeChapters.map(chapter =>
        chapter.id === chapterId
          ? {
              ...chapter,
              sections: chapter.sections.map(section =>
                section.id === sectionId
                  ? { ...section, [field]: value }
                  : section
              )
            }
          : chapter
      )
    );
  };

  // Delete section
  const deleteSection = (chapterId: string, sectionId: string) => {
    if (confirm('Are you sure you want to delete this section? All learning materials will be lost.')) {
      setChapters(
        safeChapters.map(chapter =>
          chapter.id === chapterId
            ? {
                ...chapter,
                sections: chapter.sections.filter(section => section.id !== sectionId)
              }
            : chapter
        )
      );
      setExpandedSection(null);
    }
  };

  // Move section up/down within chapter
  const moveSection = (chapterId: string, sectionId: string, direction: 'up' | 'down') => {
    const chapter = safeChapters.find(ch => ch.id === chapterId);
    if (!chapter) return;

    const currentIndex = chapter.sections.findIndex(sec => sec.id === sectionId);
    if (
      (direction === 'up' && currentIndex === 0) ||
      (direction === 'down' && currentIndex === chapter.sections.length - 1)
    ) return;

    const newSections = [...chapter.sections];
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    [newSections[currentIndex], newSections[targetIndex]] = 
    [newSections[targetIndex], newSections[currentIndex]];
    
    newSections.forEach((section, index) => {
      section.order = index + 1;
    });

    setChapters(
      safeChapters.map(ch =>
        ch.id === chapterId
          ? { ...ch, sections: newSections }
          : ch
      )
    );
  };

  // Add learning material to section
  const addLearningMaterial = (chapterId: string, sectionId: string, type: ILearningMaterial['type']) => {
    const chapter = safeChapters.find(ch => ch.id === chapterId);
    const section = chapter?.sections.find(sec => sec.id === sectionId);
    if (!section) return;

    const newMaterial: ILearningMaterial = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      title: `New ${type.charAt(0).toUpperCase() + type.slice(1)}`,
      content: '',
      order: section.learningMaterials.length + 1,
    };

    setChapters(
      safeChapters.map(chapter =>
        chapter.id === chapterId
          ? {
              ...chapter,
              sections: chapter.sections.map(section =>
                section.id === sectionId
                  ? {
                      ...section,
                      learningMaterials: [...section.learningMaterials, newMaterial]
                    }
                  : section
              )
            }
          : chapter
      )
    );
  };

  // Update learning material
  const updateLearningMaterial = (
    chapterId: string, 
    sectionId: string, 
    materialId: string, 
    field: string, 
    value: string | number
  ) => {
    setChapters(
      safeChapters.map(chapter =>
        chapter.id === chapterId
          ? {
              ...chapter,
              sections: chapter.sections.map(section =>
                section.id === sectionId
                  ? {
                      ...section,
                      learningMaterials: section.learningMaterials.map(material =>
                        material.id === materialId
                          ? { ...material, [field]: value }
                          : material
                      )
                    }
                  : section
              )
            }
          : chapter
      )
    );
  };

  // Delete learning material
  const deleteLearningMaterial = (chapterId: string, sectionId: string, materialId: string) => {
    if (confirm('Are you sure you want to delete this learning material?')) {
      // First remove from Firebase if it exists
      removeFile(chapterId, sectionId, materialId);
      
      setChapters(
        safeChapters.map(chapter =>
          chapter.id === chapterId
            ? {
                ...chapter,
                sections: chapter.sections.map(section =>
                  section.id === sectionId
                    ? {
                        ...section,
                        learningMaterials: section.learningMaterials.filter(material => material.id !== materialId)
                      }
                    : section
                )
              }
            : chapter
        )
      );
    }
  };

  // Get material type icon with enhanced styling
  const getMaterialIcon = (type: ILearningMaterial['type']) => {
    const iconClass = "w-4 h-4 transition-all duration-200";
    
    switch (type) {
      case 'video':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        );
      case 'document':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      case 'quiz':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'assignment':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        );
      default:
        return null;
    }
  };

  // Get file type acceptance string
  const getAcceptedTypes = (type: ILearningMaterial['type']): string => {
    switch (type) {
      case 'video':
        return 'video/*';
      case 'document':
        return '.pdf,.doc,.docx,.txt,.ppt,.pptx';
      case 'quiz':
      case 'assignment':
        return '.pdf,.doc,.docx,.txt';
      default:
        return '*/*';
    }
  };

  return (
    <div className="space-y-8 p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 min-h-screen">
      {/* Course Overview Dashboard */}
      {safeChapters.length > 0 && (
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-pink-600/10 backdrop-blur-sm border border-white/10 rounded-2xl p-6 mb-8">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5" />
          <div className="relative">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-6">
              Course Overview
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="group hover:scale-105 transition-all duration-300">
                <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/20 backdrop-blur-sm border border-blue-500/30 rounded-xl p-6 shadow-lg hover:shadow-blue-500/20">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-blue-400">{safeChapters.length}</div>
                      <div className="text-sm text-blue-300/80 font-medium">Chapters</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="group hover:scale-105 transition-all duration-300">
                <div className="bg-gradient-to-r from-green-500/20 to-emerald-600/20 backdrop-blur-sm border border-green-500/30 rounded-xl p-6 shadow-lg hover:shadow-green-500/20">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-green-400">
                        {safeChapters.reduce((total, chapter) => total + (chapter.sections?.length || 0), 0)}
                      </div>
                      <div className="text-sm text-green-300/80 font-medium">Sections</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="group hover:scale-105 transition-all duration-300">
                <div className="bg-gradient-to-r from-purple-500/20 to-pink-600/20 backdrop-blur-sm border border-purple-500/30 rounded-xl p-6 shadow-lg hover:shadow-purple-500/20">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2C7 1.45 7.45 1 8 1H16C16.55 1 17 1.45 17 2V4H20C20.55 4 21 4.45 21 5S20.55 6 20 6H19V19C19 20.1 18.1 21 17 21H7C5.9 21 5 20.1 5 19V6H4C3.45 6 3 5.55 3 5S3.45 4 4 4H7Z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-purple-400">
                        {safeChapters.reduce((total, chapter) => 
                          total + (chapter.sections?.reduce((sectionTotal, section) => 
                            sectionTotal + (section.learningMaterials?.length || 0), 0) || 0), 0
                        )}
                      </div>
                      <div className="text-sm text-purple-300/80 font-medium">Materials</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {safeChapters.length === 0 ? (
        <div className="text-center py-20 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-pink-600/5 rounded-3xl" />
          <div className="relative border-2 border-dashed border-white/20 rounded-3xl p-12 backdrop-blur-sm">
            <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold text-white mb-4">Ready to Start Building?</h3>
            <p className="text-xl text-gray-400 mb-8 max-w-md mx-auto">Create your first chapter and begin structuring your course content.</p>
            <Button 
              onClick={addChapter} 
              size="lg"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-2xl hover:shadow-blue-500/25 transform hover:scale-105 transition-all duration-300"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create Your First Chapter
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {safeChapters.map((chapter, chapterIndex) => (
            <div key={chapter.id} className="group relative overflow-hidden bg-slate-800/40 backdrop-blur-sm border border-white/10 rounded-2xl shadow-2xl hover:shadow-blue-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              
              {/* Chapter Header */}
              <div className="relative p-6 bg-gradient-to-r from-slate-800/60 to-slate-900/60 backdrop-blur-sm border-b border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                      {chapterIndex + 1}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors duration-300">
                        {chapter.title}
                      </h3>
                      <p className="text-sm text-gray-400 flex items-center space-x-4 mt-1">
                        <span className="flex items-center">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                          </svg>
                          {chapter.sections?.length || 0} sections
                        </span>
                        <span className="flex items-center">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2C7 1.45 7.45 1 8 1H16C16.55 1 17 1.45 17 2V4H20C20.55 4 21 4.45 21 5S20.55 6 20 6H19V19C19 20.1 18.1 21 17 21H7C5.9 21 5 20.1 5 19V6H4C3.45 6 3 5.55 3 5S3.45 4 4 4H7Z" />
                          </svg>
                          {(chapter.sections || []).reduce((total, section) => total + (section.learningMaterials?.length || 0), 0)} materials
                        </span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {/* Move Chapter Buttons */}
                    <button
                      type="button"
                      onClick={() => moveChapter(chapter.id, 'up')}
                      disabled={chapterIndex === 0}
                      className="p-2 bg-slate-700/50 hover:bg-slate-600/50 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-all duration-200 hover:scale-110"
                      title="Move up"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveChapter(chapter.id, 'down')}
                      disabled={chapterIndex === safeChapters.length - 1}
                      className="p-2 bg-slate-700/50 hover:bg-slate-600/50 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-all duration-200 hover:scale-110"
                      title="Move down"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    
                    {/* Expand/Collapse Button */}
                    <button
                      type="button"
                      onClick={() => setExpandedChapter(
                        expandedChapter === chapter.id ? null : chapter.id
                      )}
                      className="p-2 bg-slate-700/50 hover:bg-blue-600/50 text-gray-400 hover:text-blue-400 rounded-lg transition-all duration-200 hover:scale-110"
                      title={expandedChapter === chapter.id ? 'Collapse' : 'Expand'}
                    >
                      <svg
                        className={`w-5 h-5 transition-transform duration-300 ${
                          expandedChapter === chapter.id ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    
                    {/* Delete Chapter Button */}
                    <button
                      type="button"
                      onClick={() => deleteChapter(chapter.id)}
                      className="p-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 hover:text-red-300 rounded-lg transition-all duration-200 hover:scale-110"
                      title="Delete chapter"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Chapter Form Fields */}
                {expandedChapter === chapter.id && (
                  <div className="mt-6 pt-6 border-t border-white/10 space-y-4 animate-in slide-in-from-top duration-300">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <Label className="text-gray-300 text-sm font-medium mb-2 block">Chapter Title</Label>
                        <Input
                          type="text"
                          placeholder="Enter chapter title..."
                          value={chapter.title}
                          onChange={(e) => updateChapter(chapter.id, 'title', e.target.value)}
                          className="bg-slate-700/50 border-slate-600/50 text-white placeholder:text-gray-400 rounded-lg focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                        />
                      </div>
                      <div>
                        <Label className="text-gray-300 text-sm font-medium mb-2 block">Chapter Description</Label>
                        <textarea
                          placeholder="Describe what this chapter covers..."
                          value={chapter.description}
                          onChange={(e) => updateChapter(chapter.id, 'description', e.target.value)}
                          className="w-full h-10 p-3 bg-slate-700/50 border border-slate-600/50 text-white placeholder:text-gray-400 rounded-lg resize-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sections */}
              {expandedChapter === chapter.id && (
                <div className="p-6 space-y-4 animate-in fade-in duration-300">
                  {(!chapter.sections || chapter.sections.length === 0) ? (
                    <div className="text-center py-12 border-2 border-dashed border-slate-600/50 rounded-xl bg-slate-800/20 backdrop-blur-sm">
                      <div className="w-16 h-16 bg-gradient-to-r from-gray-600 to-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      </div>
                      <p className="text-gray-400 mb-6 text-lg">No sections in this chapter yet</p>
                      <Button
                        type="button"
                        onClick={() => addSection(chapter.id)}
                        variant="outline"
                        className="border-blue-500/50 text-blue-400 hover:bg-blue-600/20 hover:border-blue-400 transition-all duration-200 px-6 py-2 rounded-lg"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add First Section
                      </Button>
                    </div>
                  ) : (
                    (chapter.sections || []).map((section, sectionIndex) => (
                      <div key={section.id} className="bg-slate-700/30 backdrop-blur-sm border border-slate-600/50 rounded-xl overflow-hidden hover:border-slate-500/50 transition-all duration-300">
                        {/* Section Header */}
                        <div className="p-4 bg-slate-800/20 border-b border-slate-600/30">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="px-3 py-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-bold rounded-full">
                                {chapterIndex + 1}.{sectionIndex + 1}
                              </div>
                              <div>
                                <h4 className="text-white font-semibold">
                                  {section.title}
                                </h4>
                                <p className="text-xs text-gray-400 flex items-center mt-1">
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2C7 1.45 7.45 1 8 1H16C16.55 1 17 1.45 17 2V4H20C20.55 4 21 4.45 21 5S20.55 6 20 6H19V19C19 20.1 18.1 21 17 21H7C5.9 21 5 20.1 5 19V6H4C3.45 6 3 5.55 3 5S3.45 4 4 4H7Z" />
                                  </svg>
                                  {section.learningMaterials?.length || 0} materials
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-1">
                              {/* Move Section Buttons */}
                              <button
                                type="button"
                                onClick={() => moveSection(chapter.id, section.id, 'up')}
                                disabled={sectionIndex === 0}
                                className="p-1.5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed rounded transition-all duration-200 hover:bg-slate-600/30"
                                title="Move section up"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSection(chapter.id, section.id, 'down')}
                                disabled={sectionIndex === chapter.sections.length - 1}
                                className="p-1.5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed rounded transition-all duration-200 hover:bg-slate-600/30"
                                title="Move section down"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </button>
                              
                              {/* Expand Section Button */}
                              <button
                                type="button"
                                onClick={() => setExpandedSection(
                                  expandedSection === section.id ? null : section.id
                                )}
                                className="p-1.5 text-gray-400 hover:text-blue-400 rounded transition-all duration-200 hover:bg-blue-600/20"
                                title={expandedSection === section.id ? 'Collapse' : 'Expand'}
                              >
                                <svg
                                  className={`w-4 h-4 transition-transform duration-300 ${
                                    expandedSection === section.id ? 'rotate-180' : ''
                                  }`}
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </button>
                              
                              {/* Delete Section Button */}
                              <button
                                type="button"
                                onClick={() => deleteSection(chapter.id, section.id)}
                                className="p-1.5 text-red-400 hover:text-red-300 rounded transition-all duration-200 hover:bg-red-600/20"
                                title="Delete section"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          </div>
                          
                          {/* Section Form Fields */}
                          {expandedSection === section.id && (
                            <div className="mt-4 pt-4 border-t border-slate-600/30 space-y-3 animate-in slide-in-from-top duration-200">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-gray-400 text-xs font-medium mb-2 block">Section Title</Label>
                                  <Input
                                    type="text"
                                    placeholder="Enter section title..."
                                    value={section.title}
                                    onChange={(e) => updateSection(chapter.id, section.id, 'title', e.target.value)}
                                    className="bg-slate-600/50 border-slate-500/50 text-white text-sm h-8 rounded focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all duration-200"
                                  />
                                </div>
                                <div>
                                  <Label className="text-gray-400 text-xs font-medium mb-2 block">Section Description</Label>
                                  <Input
                                    type="text"
                                    placeholder="Brief description..."
                                    value={section.description}
                                    onChange={(e) => updateSection(chapter.id, section.id, 'description', e.target.value)}
                                    className="bg-slate-600/50 border-slate-500/50 text-white text-sm h-8 rounded focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all duration-200"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Learning Materials */}
                        {expandedSection === section.id && (
                          <div className="p-4">
                            <div className="space-y-3">
                              {section.learningMaterials.length === 0 ? (
                                <div className="text-center py-8 border border-dashed border-slate-600/50 rounded-lg bg-slate-800/20">
                                  <div className="w-12 h-12 bg-gradient-to-r from-gray-600 to-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2C7 1.45 7.45 1 8 1H16C16.55 1 17 1.45 17 2V4H20C20.55 4 21 4.45 21 5S20.55 6 20 6H19V19C19 20.1 18.1 21 17 21H7C5.9 21 5 20.1 5 19V6H4C3.45 6 3 5.55 3 5S3.45 4 4 4H7Z" />
                                    </svg>
                                  </div>
                                  <p className="text-gray-400 text-sm mb-4">No learning materials yet</p>
                                  <div className="flex justify-center gap-2 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'video')}
                                      className="px-3 py-1.5 bg-gradient-to-r from-red-600/20 to-red-500/20 border border-red-500/30 text-red-300 text-xs rounded-lg hover:from-red-600/30 hover:to-red-500/30 transition-all duration-200 flex items-center space-x-1"
                                    >
                                      {getMaterialIcon('video')}
                                      <span>Video</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'document')}
                                      className="px-3 py-1.5 bg-gradient-to-r from-blue-600/20 to-blue-500/20 border border-blue-500/30 text-blue-300 text-xs rounded-lg hover:from-blue-600/30 hover:to-blue-500/30 transition-all duration-200 flex items-center space-x-1"
                                    >
                                      {getMaterialIcon('document')}
                                      <span>Document</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'quiz')}
                                      className="px-3 py-1.5 bg-gradient-to-r from-green-600/20 to-green-500/20 border border-green-500/30 text-green-300 text-xs rounded-lg hover:from-green-600/30 hover:to-green-500/30 transition-all duration-200 flex items-center space-x-1"
                                    >
                                      {getMaterialIcon('quiz')}
                                      <span>Quiz</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'assignment')}
                                      className="px-3 py-1.5 bg-gradient-to-r from-purple-600/20 to-purple-500/20 border border-purple-500/30 text-purple-300 text-xs rounded-lg hover:from-purple-600/30 hover:to-purple-500/30 transition-all duration-200 flex items-center space-x-1"
                                    >
                                      {getMaterialIcon('assignment')}
                                      <span>Assignment</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  {section.learningMaterials.map((material, materialIndex) => (
                                    <div key={material.id} className="bg-slate-600/20 backdrop-blur-sm border border-slate-500/30 rounded-lg p-4 hover:border-slate-400/50 transition-all duration-300">
                                      <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center space-x-3">
                                          <div className={`p-2 rounded-lg text-xs font-medium flex items-center space-x-2 ${
                                            material.type === 'video' ? 'bg-gradient-to-r from-red-600/20 to-red-500/20 text-red-300 border border-red-500/30' :
                                            material.type === 'document' ? 'bg-gradient-to-r from-blue-600/20 to-blue-500/20 text-blue-300 border border-blue-500/30' :
                                            material.type === 'quiz' ? 'bg-gradient-to-r from-green-600/20 to-green-500/20 text-green-300 border border-green-500/30' :
                                            'bg-gradient-to-r from-purple-600/20 to-purple-500/20 text-purple-300 border border-purple-500/30'
                                          }`}>
                                            {getMaterialIcon(material.type)}
                                            <span className="capitalize font-semibold">{material.type}</span>
                                          </div>
                                          <span className="text-white text-sm font-medium">
                                            {material.title}
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => deleteLearningMaterial(chapter.id, section.id, material.id)}
                                          className="p-1.5 text-red-400 hover:text-red-300 rounded hover:bg-red-600/20 transition-all duration-200"
                                          title="Delete material"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                          </svg>
                                        </button>
                                      </div>
                                      
                                      <div className="space-y-3">
                                        {/* Title Field */}
                                        <div>
                                          <Label className="text-gray-400 text-xs font-medium mb-1 block">Title</Label>
                                          <Input
                                            type="text"
                                            placeholder="Material title..."
                                            value={material.title}
                                            onChange={(e) => updateLearningMaterial(chapter.id, section.id, material.id, 'title', e.target.value)}
                                            className="bg-slate-700/50 border-slate-500/50 text-white text-xs h-7 rounded focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all duration-200"
                                          />
                                        </div>

                                        {/* File Upload Section */}
                                        {(material.type === 'video' || material.type === 'document') && (
                                          <div>
                                            <Label className="text-gray-400 text-xs font-medium mb-2 block">
                                              Upload {material.type}
                                            </Label>
                                            {!material.fileName ? (
                                              <div className="mt-1">
                                                <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-slate-500/50 border-dashed rounded-lg cursor-pointer bg-slate-700/20 hover:bg-slate-700/40 transition-all duration-200 group">
                                                  <div className="flex flex-col items-center justify-center pt-2 pb-2">
                                                    <svg className="w-8 h-8 mb-2 text-gray-400 group-hover:text-blue-400 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                                    </svg>
                                                    <p className="text-xs text-gray-400 group-hover:text-blue-400 transition-colors duration-200 font-medium">
                                                      Click to upload {material.type}
                                                    </p>
                                                    <p className="text-xs text-gray-500 mt-1">
                                                      {material.type === 'video' ? 'MP4, AVI, MOV' : 'PDF, DOC, DOCX, PPT'}
                                                    </p>
                                                  </div>
                                                  <input
                                                    type="file"
                                                    className="hidden"
                                                    accept={getAcceptedTypes(material.type)}
                                                    onChange={(e) => {
                                                      const file = e.target.files?.[0];
                                                      if (file) {
                                                        handleFileUpload(chapter.id, section.id, material.id, file);
                                                      }
                                                    }}
                                                  />
                                                </label>
                                              </div>
                                            ) : (
                                              <div className="mt-1 bg-slate-700/40 border border-slate-500/50 rounded-lg p-3">
                                                {material.uploading ? (
                                                  <div className="space-y-3">
                                                    <div className="flex items-center space-x-3">
                                                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-400"></div>
                                                      <span className="text-xs text-gray-400">Uploading to Firebase...</span>
                                                      <span className="text-xs text-blue-400 font-semibold">
                                                        {Math.round(material.uploadProgress || 0)}%
                                                      </span>
                                                    </div>
                                                    {/* Progress Bar */}
                                                    <div className="w-full bg-slate-600 rounded-full h-1.5">
                                                      <div 
                                                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-1.5 rounded-full transition-all duration-300" 
                                                        style={{ width: `${material.uploadProgress || 0}%` }}
                                                      ></div>
                                                    </div>
                                                  </div>
                                                ) : (
                                                  <div className="flex items-center justify-between">
                                                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                                                      <div className={`p-1.5 rounded ${
                                                        material.type === 'video' ? 'bg-red-600/20 text-red-300' : 'bg-blue-600/20 text-blue-300'
                                                      }`}>
                                                        {getMaterialIcon(material.type)}
                                                      </div>
                                                      <div className="min-w-0 flex-1">
                                                        <p className="text-xs text-white truncate font-medium">{material.fileName}</p>
                                                        <p className="text-xs text-gray-400">{formatFileSize(material.fileSize || 0)}</p>
                                                      </div>
                                                    </div>
                                                    <div className="flex items-center space-x-3">
                                                      {material.type === 'video' && material.url && (
                                                        <div className="relative group/preview">
                                                          <video
                                                            src={material.url}
                                                            className="w-16 h-10 object-cover rounded border border-slate-500 shadow-sm"
                                                            muted
                                                          />
                                                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/preview:opacity-100 transition-opacity duration-200 rounded flex items-center justify-center">
                                                            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                                                              <path d="M8 5v14l11-7z"/>
                                                            </svg>
                                                          </div>
                                                        </div>
                                                      )}
                                                      <div className="flex items-center space-x-1">
                                                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                                                        <span className="text-xs text-green-400 font-medium">Uploaded</span>
                                                      </div>
                                                      <button
                                                        type="button"
                                                        onClick={() => removeFile(chapter.id, section.id, material.id)}
                                                        className="p-1.5 text-red-400 hover:text-red-300 rounded hover:bg-red-600/20 transition-all duration-200"
                                                        title="Remove file"
                                                      >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                        </svg>
                                                      </button>
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {/* Duration for videos */}
                                        {material.type === 'video' && (
                                          <div>
                                            <Label className="text-gray-400 text-xs font-medium mb-1 block">Duration (minutes)</Label>
                                            <Input
                                              type="number"
                                              placeholder="0"
                                              value={material.duration || ''}
                                              onChange={(e) => updateLearningMaterial(chapter.id, section.id, material.id, 'duration', parseInt(e.target.value) || 0)}
                                              className="bg-slate-700/50 border-slate-500/50 text-white text-xs h-7 rounded focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all duration-200"
                                            />
                                          </div>
                                        )}
                                        
                                        {/* Content for quiz and assignment */}
                                        {(material.type === 'quiz' || material.type === 'assignment') && (
                                          <div>
                                            <Label className="text-gray-400 text-xs font-medium mb-1 block">
                                              {material.type === 'quiz' ? 'Quiz Questions' : 'Assignment Instructions'}
                                            </Label>
                                            <textarea
                                              placeholder={`Enter ${material.type} content...`}
                                              value={material.content || ''}
                                              onChange={(e) => updateLearningMaterial(chapter.id, section.id, material.id, 'content', e.target.value)}
                                              className="w-full h-20 p-3 bg-slate-700/50 border border-slate-500/50 text-white placeholder:text-gray-400 rounded-lg resize-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 text-xs transition-all duration-200"
                                            />
                                            
                                            {/* Optional file upload for quiz/assignment */}
                                            <div className="mt-3">
                                              <Label className="text-gray-400 text-xs font-medium mb-1 block">Supporting file (optional)</Label>
                                              {!material.fileName ? (
                                                <div className="mt-1">
                                                  <label className="flex flex-col items-center justify-center w-full h-16 border border-slate-500/50 border-dashed rounded-lg cursor-pointer bg-slate-700/20 hover:bg-slate-700/40 transition-all duration-200 group">
                                                    <div className="flex items-center space-x-2">
                                                      <svg className="w-4 h-4 text-gray-400 group-hover:text-blue-400 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                      </svg>
                                                      <p className="text-xs text-gray-400 group-hover:text-blue-400 transition-colors duration-200">Add supporting file</p>
                                                    </div>
                                                    <input
                                                      type="file"
                                                      className="hidden"
                                                      accept={getAcceptedTypes(material.type)}
                                                      onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) {
                                                          handleFileUpload(chapter.id, section.id, material.id, file);
                                                        }
                                                      }}
                                                    />
                                                  </label>
                                                </div>
                                              ) : (
                                                <div className="mt-1 bg-slate-700/40 border border-slate-500/50 rounded-lg p-2">
                                                  <div className="flex items-center justify-between">
                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                      <div className="p-1 rounded bg-slate-600/50">
                                                        <svg className="w-3 h-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                      </div>
                                                      <div className="min-w-0 flex-1">
                                                        <p className="text-xs text-white truncate font-medium">{material.fileName}</p>
                                                        <p className="text-xs text-gray-400">{formatFileSize(material.fileSize || 0)}</p>
                                                      </div>
                                                    </div>
                                                    <button
                                                      type="button"
                                                      onClick={() => removeFile(chapter.id, section.id, material.id)}
                                                      className="p-1 text-red-400 hover:text-red-300 rounded hover:bg-red-600/20 transition-all duration-200"
                                                      title="Remove file"
                                                    >
                                                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                      </svg>
                                                    </button>
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                  
                                  {/* Add Material Buttons */}
                                  <div className="flex justify-center gap-2 pt-4 border-t border-slate-600/30">
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'video')}
                                      className="px-3 py-2 bg-gradient-to-r from-red-600/20 to-red-500/20 border border-red-500/30 text-red-300 text-xs rounded-lg hover:from-red-600/30 hover:to-red-500/30 transition-all duration-200 flex items-center space-x-2 hover:scale-105"
                                    >
                                      {getMaterialIcon('video')}
                                      <span className="font-medium">Add Video</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'document')}
                                      className="px-3 py-2 bg-gradient-to-r from-blue-600/20 to-blue-500/20 border border-blue-500/30 text-blue-300 text-xs rounded-lg hover:from-blue-600/30 hover:to-blue-500/30 transition-all duration-200 flex items-center space-x-2 hover:scale-105"
                                    >
                                      {getMaterialIcon('document')}
                                      <span className="font-medium">Add Document</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'quiz')}
                                      className="px-3 py-2 bg-gradient-to-r from-green-600/20 to-green-500/20 border border-green-500/30 text-green-300 text-xs rounded-lg hover:from-green-600/30 hover:to-green-500/30 transition-all duration-200 flex items-center space-x-2 hover:scale-105"
                                    >
                                      {getMaterialIcon('quiz')}
                                      <span className="font-medium">Add Quiz</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addLearningMaterial(chapter.id, section.id, 'assignment')}
                                      className="px-3 py-2 bg-gradient-to-r from-purple-600/20 to-purple-500/20 border border-purple-500/30 text-purple-300 text-xs rounded-lg hover:from-purple-600/30 hover:to-purple-500/30 transition-all duration-200 flex items-center space-x-2 hover:scale-105"
                                    >
                                      {getMaterialIcon('assignment')}
                                      <span className="font-medium">Add Assignment</span>
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}

                  {/* Add Section Button */}
                  <Button
                    type="button"
                    onClick={() => addSection(chapter.id)}
                    variant="outline"
                    className="w-full border-blue-500/50 text-blue-400 hover:bg-blue-600/20 hover:border-blue-400/70 mt-4 py-3 rounded-xl transition-all duration-300 hover:scale-105 backdrop-blur-sm"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Section to Chapter {chapterIndex + 1}
                  </Button>
                </div>
              )}
            </div>
          ))}

          {/* Add Chapter Button */}
          <div className="flex justify-center pt-6">
            <Button
              type="button"
              onClick={addChapter}
              size="lg"
              className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 text-white px-12 py-4 rounded-2xl font-semibold text-lg shadow-2xl hover:shadow-blue-500/25 transform hover:scale-105 transition-all duration-300 backdrop-blur-sm border border-white/10"
            >
              <svg className="w-6 h-6 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add New Chapter
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditCourseSections;
