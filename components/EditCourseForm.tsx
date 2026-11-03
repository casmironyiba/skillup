'use client';

import { ChangeEvent, FC, useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ICourse, IChapter } from '@/types/user';
import {
  uploadToCloudinary,
  collectFiles,
  replaceFilesDeep,
  stripTransientFields,
  hasActiveUploads,
} from '@/lib/uploadToCloudinary';
import { validateCurriculum } from '@/lib/validateCurriculum';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { GoBackButton } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import EditCourseSections from './EditCourseSections';

interface EditCourseProps {
  course: ICourse;
  onSave: (updatedCourse: ICourse) => void;
  onCancel: () => void;
}

const options = [
  { value: 'web', label: 'Web Development' },
  { value: 'app', label: 'Mobile Development' },
  { value: 'graphics', label: 'Graphic Design' },
  { value: 'ai', label: 'Artificial Intelligence' },
  { value: 'data', label: 'Data Science' },
  { value: 'cybersecurity', label: 'Cybersecurity' },
];

const levelOptions = [
  { value: 'Beginner', label: 'Beginner' },
  { value: 'Intermediate', label: 'Intermediate' },
  { value: 'Advanced', label: 'Advanced' },
];

// Convert the old flat sections format back to chapters (for backward compatibility)
const convertSectionsToChapters = (sections: any[]): IChapter[] => {
  const chaptersMap = new Map<string, IChapter>();

  sections.forEach((section) => {
    if (section.type === 'chapter' || section.isChapter) {
      chaptersMap.set(section.id, {
        id: section.id,
        title: section.title,
        description: section.description,
        sections: [],
        order: section.order || 0,
      });
    } else {
      const chapterId = section.chapterId || 'default';

      if (!chaptersMap.has(chapterId)) {
        chaptersMap.set(chapterId, {
          id: chapterId,
          title: section.chapterTitle || 'Chapter 1',
          description: '',
          sections: [],
          order: 1,
        });
      }

      const chapter = chaptersMap.get(chapterId)!;
      chapter.sections.push({
        id: section.id,
        title: section.title,
        description: section.description,
        learningMaterials: section.learningMaterials || [],
        order: section.order || chapter.sections.length + 1,
      });
    }
  });

  return Array.from(chaptersMap.values()).sort((a, b) => a.order - b.order);
};

// Convert chapters structure to the flat sections list stored on the course
const convertChaptersToSections = (chapters: IChapter[]) => {
  const sections: any[] = [];

  chapters.forEach((chapter, chapterIndex) => {
    sections.push({
      id: chapter.id,
      type: 'chapter',
      title: chapter.title,
      description: chapter.description,
      order: chapterIndex + 1,
      isChapter: true,
    });

    chapter.sections.forEach((section, sectionIndex) => {
      sections.push({
        id: section.id,
        type: 'section',
        title: section.title,
        description: section.description,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        order: sectionIndex + 1,
        learningMaterials: section.learningMaterials,
        isChapter: false,
      });
    });
  });

  return sections;
};

const EditCourse: FC<EditCourseProps> = ({ course, onSave, onCancel }) => {
  const { user } = useAuth();

  // Initialize state from course data
  const [title, setTitle] = useState(course.title || '');
  const [description, setDescription] = useState(course.description || '');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(course.image || null);
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(
    course.videoUrl && course.videoUrl[0] ? course.videoUrl[0] : null
  );
  const [price, setPrice] = useState<number>(course.price || 0);
  const [selectCategory, setSelectedCategory] = useState(course.category || '');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(course.level || 'Beginner');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [chapters, setChapters] = useState<IChapter[]>([]);
  const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Load existing chapters, or convert the old flat sections format
  useEffect(() => {
    if (course.chapters && course.chapters.length > 0) {
      setChapters(course.chapters);
    } else if (course.sections && course.sections.length > 0) {
      setChapters(convertSectionsToChapters(course.sections));
    }
  }, [course]);

  // Free any local preview URLs when the form closes
  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
      if (videoPreview?.startsWith('blob:')) URL.revokeObjectURL(videoPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e: ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);

    if (type === 'image') {
      setImage(file);
      if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
      setImagePreview(previewUrl);
    } else {
      setVideo(file);
      if (videoPreview?.startsWith('blob:')) URL.revokeObjectURL(videoPreview);
      setVideoPreview(previewUrl);
    }
  };

  const handleSelectChange = (value: string) => setSelectedCategory(value);

  const handleLevelChange = (value: string) =>
    setLevel(value as 'Beginner' | 'Intermediate' | 'Advanced');

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    const fail = (message: string) => {
      setSubmitMessage({ type: 'error', message });
      setTimeout(() => setSubmitMessage(null), 5000);
    };

    if (!title || !description || !selectCategory || !level) return fail('Please provide all required fields');
    if (!user) return fail('You must be logged in to edit a course');
    if (hasActiveUploads(chapters)) return fail('Please wait for your chapter files to finish uploading.');

    // Catch blank titles and missing files before anything uploads
    const curriculumProblem = validateCurriculum(chapters);
    if (curriculumProblem) return fail(curriculumProblem);

    setUploading(true);
    setProgress(0);

    try {
      // Progress across every file: cover image, preview video and any chapter files still local
      const files = [image, video, ...collectFiles(chapters)].filter(Boolean) as File[];
      const totalBytes = files.reduce((sum, f) => sum + f.size, 0) || 1;
      let doneBytes = 0;

      const uploadOne = async (file: File, folder: string) => {
        const url = await uploadToCloudinary(file, folder, (loaded) =>
          setProgress(((doneBytes + loaded) / totalBytes) * 100)
        );
        doneBytes += file.size;
        setProgress((doneBytes / totalBytes) * 100);
        return url;
      };

      const imageUrl = image ? await uploadOne(image, 'courses/images') : course.image;
      const previewVideoUrl = video ? await uploadOne(video, 'courses/videos') : course.videoUrl?.[0];

      // Safety net: swap any File objects left in the tree for their uploaded URLs,
      // then drop editor-only fields (progress data, thumbnails) before saving
      const uploadedChapters = stripTransientFields(
        await replaceFilesDeep(chapters, (file) => uploadOne(file, 'courses/chapters'))
      );
      const sections = convertChaptersToSections(uploadedChapters);

      const res = await fetch(`/api/instructor/courses/${course.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category: selectCategory,
          level,
          price,
          image: imageUrl,
          videoUrl: previewVideoUrl ? [previewVideoUrl] : [],
          chapters: uploadedChapters,
          sections,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `Request failed (${res.status})`);
      }
      const { course: updatedCourse } = await res.json();

      setUploading(false);
      setSubmitMessage({
        type: 'success',
        message: 'Course updated successfully! Changes will be reviewed by admin.',
      });

      setTimeout(() => {
        setSubmitMessage(null);
        onSave(updatedCourse as ICourse);
      }, 2000);
    } catch (error) {
      console.error('Update error:', error);
      setUploading(false);
      fail(`Failed to update course: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Submit Message Notification */}
      {submitMessage && (
        <div
          className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg border backdrop-blur-sm max-w-md ${
            submitMessage.type === 'success'
              ? 'bg-green-900/80 border-green-600/50 text-green-100'
              : 'bg-red-900/80 border-red-600/50 text-red-100'
          }`}
        >
          <div className="flex items-start gap-3">
            {submitMessage.type === 'success' ? (
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            )}
            <p className="text-sm font-medium">{submitMessage.message}</p>
          </div>
        </div>
      )}

      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 lg:px-8">
        <div className="max-w-5xl mx-auto">
          {/* Header Section */}
          <div className="mb-8">
            <GoBackButton
              onClick={onCancel}
              className="mb-6 bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all duration-200 backdrop-blur-sm"
            >
              ← Back to Courses
            </GoBackButton>

            <div className="text-center space-y-4">
              <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border border-orange-500/20 rounded-full text-orange-300 text-sm font-medium backdrop-blur-sm">
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
                Course Editor
              </div>
              <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Edit Course
              </h1>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                Update your course content. Changes will be reviewed before going live.
              </p>
            </div>
          </div>

          {/* Main Form */}
          <form onSubmit={handleUpdate} className="space-y-8">
            {/* Course Details Card */}
            <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
              <div className="flex items-center mb-6">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5zm3 3a1 1 0 011-1h1a1 1 0 110 2H8a1 1 0 01-1-1zm3 0a1 1 0 011-1h3a1 1 0 110 2h-3a1 1 0 01-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-white">Course Information</h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Title */}
                <div className="lg:col-span-2 space-y-2">
                  <Label htmlFor="title" className="text-slate-300 font-medium">Course Title *</Label>
                  <Input
                    type="text"
                    id="title"
                    placeholder="Enter an engaging course title..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 text-lg transition-all duration-200"
                  />
                </div>

                {/* Description */}
                <div className="lg:col-span-2 space-y-2">
                  <Label htmlFor="description" className="text-slate-300 font-medium">Course Description *</Label>
                  <textarea
                    id="description"
                    placeholder="Describe what students will learn in this course..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    className="w-full h-32 p-4 bg-slate-800/50 border border-slate-700/50 text-white placeholder:text-slate-500 rounded-lg resize-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
                  />
                </div>

                {/* Course Code (read-only: it can't be changed after creation) */}
                <div className="space-y-2">
                  <Label className="text-slate-300 font-medium">Course Code</Label>
                  <Input
                    value={course.code ?? ''}
                    disabled
                    className="bg-slate-800/30 border-slate-700/50 text-slate-400 h-12 font-mono"
                  />
                </div>

                {/* Price */}
                <div className="space-y-2">
                  <Label htmlFor="price" className="text-slate-300 font-medium">Course Price *</Label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-lg font-medium">$</span>
                    <Input
                      id="price"
                      type="number"
                      placeholder="0.00"
                      value={price}
                      onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                      required
                      min="0"
                      step="0.01"
                      className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 pl-8 text-lg transition-all duration-200"
                    />
                  </div>
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label htmlFor="category" className="text-slate-300 font-medium">Category *</Label>
                  <Select value={selectCategory} onValueChange={handleSelectChange} required>
                    <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
                      <SelectValue placeholder="Select a category..." />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {options.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="text-white hover:bg-slate-700 focus:bg-slate-700"
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Level */}
                <div className="space-y-2">
                  <Label htmlFor="level" className="text-slate-300 font-medium">Difficulty Level *</Label>
                  <Select value={level} onValueChange={handleLevelChange} required>
                    <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
                      <SelectValue placeholder="Select difficulty level..." />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {levelOptions.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="text-white hover:bg-slate-700 focus:bg-slate-700"
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Media Upload Card */}
            <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
              <div className="flex items-center mb-6">
                <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-white">Course Media</h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Image Upload with Preview */}
                <div className="space-y-3">
                  <Label className="text-slate-300 font-medium">Course Thumbnail</Label>
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleChange(e, 'image')}
                      className="hidden"
                      id="image-upload"
                    />
                    <label
                      htmlFor="image-upload"
                      className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${
                        imagePreview ? 'h-48' : 'h-32'
                      }`}
                    >
                      {imagePreview ? (
                        <div className="relative w-full h-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imagePreview}
                            alt="Course thumbnail"
                            className="w-full h-full object-cover rounded-lg"
                            onError={() => setImagePreview(null)}
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center">
                            <p className="text-white text-sm font-medium">Click to change image</p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <p className="text-slate-400 group-hover:text-blue-400 text-sm mt-2 transition-colors">
                            Click to upload image
                          </p>
                        </>
                      )}
                    </label>
                  </div>
                  {image && <p className="text-xs text-slate-400">New file: {image.name}</p>}
                  {!image && course.image && <p className="text-xs text-slate-500">Current: Using existing image</p>}
                </div>

                {/* Video Upload with Preview */}
                <div className="space-y-3">
                  <Label className="text-slate-300 font-medium">Course Preview Video</Label>
                  <div className="relative">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => handleChange(e, 'video')}
                      className="hidden"
                      id="video-upload"
                    />
                    <label
                      htmlFor="video-upload"
                      className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${
                        videoPreview ? 'h-48' : 'h-32'
                      }`}
                    >
                      {videoPreview ? (
                        <div className="relative w-full h-full">
                          <video
                            src={videoPreview}
                            className="w-full h-full object-cover rounded-lg"
                            controls
                            preload="metadata"
                            onError={() => console.error('Video failed to load:', videoPreview)}
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center pointer-events-none">
                            <p className="text-white text-sm font-medium">Click to change video</p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <svg className="w-8 h-8 text-slate-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                          <p className="text-slate-400 group-hover:text-green-400 text-sm mt-2 transition-colors">
                            Click to upload video
                          </p>
                        </>
                      )}
                    </label>
                  </div>
                  {video && <p className="text-xs text-slate-400">New file: {video.name}</p>}
                  {!video && course.videoUrl?.[0] && <p className="text-xs text-slate-500">Current: Using existing video</p>}
                </div>
              </div>
            </div>

            {/* Course Structure */}
            <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
              <div className="flex items-center mb-6">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5z" clipRule="evenodd" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-white">Course Curriculum</h2>
              </div>
              <EditCourseSections chapters={chapters} setChapters={setChapters} courseId={course.id} />
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-center space-x-4 pt-4">
              <button
                type="button"
                onClick={onCancel}
                disabled={uploading}
                className="px-8 py-4 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl transition-all duration-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="group relative px-8 py-4 bg-gradient-to-r from-orange-600 via-red-600 to-orange-600 hover:from-orange-500 hover:via-red-500 hover:to-orange-500 text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-48"
              >
                {uploading && (
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-600 via-red-600 to-orange-600 rounded-xl">
                    <div
                      className="h-full bg-gradient-to-r from-orange-400 via-red-400 to-orange-400 rounded-xl transition-all duration-300 flex items-center justify-center"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
                <span className="relative flex items-center justify-center">
                  {uploading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Updating {progress.toFixed(0)}%
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Update Course
                    </>
                  )}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditCourse;
