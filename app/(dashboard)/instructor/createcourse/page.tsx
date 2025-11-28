'use client';

import { ChangeEvent, FC, useState } from 'react';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  UploadTaskSnapshot,
} from 'firebase/storage';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase-services/firebaseConfig';
import { useAuth } from '@/context/AuthContext';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { GoBackButton } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import CreateCourseSections from './CourseSections';
import Image from 'next/image';
import { IChapter, ISection } from '@/types/user';

const CreateCourse: FC = () => {
  const { user } = useAuth();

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

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [price, setPrice] = useState<number>(0);
  const [selectCategory, setSelectedCategory] = useState('');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | ''>('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [chapters, setChapters] = useState<IChapter[]>([]);
  const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement>,
    type: 'image' | 'video',
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      if (type === 'image') {
        setImage(file);
        const previewUrl = URL.createObjectURL(file);
        setImagePreview(previewUrl);
      } else {
        setVideo(file);
        const previewUrl = URL.createObjectURL(file);
        setVideoPreview(previewUrl);
      }
    }
  };

  const handleSelectChange = (value: string) => {
    setSelectedCategory(value);
    console.log('Selected:', value);
  };

  const handleLevelChange = (value: string) => {
    setLevel(value as 'Beginner' | 'Intermediate' | 'Advanced');
  };

  // Convert chapters structure to flat sections array for backward compatibility
  const convertChaptersToSections = (chapters: IChapter[]): ISection[] => {
    const sections: ISection[] = [];

    chapters.forEach((chapter) => {
      // Add all sections from each chapter to the flat array
      chapter.sections.forEach((section) => {
        sections.push({
          ...section,
          // Add chapter reference for context
          title: `${chapter.title} - ${section.title}`,
          description: section.description || `Part of chapter: ${chapter.title}`,
        });
      });
    });

    return sections;
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!image || !video || !title || !description || !selectCategory || !level) {
      setSubmitMessage({
        type: 'error',
        message: 'Please provide all required fields including level and category'
      });
      setTimeout(() => setSubmitMessage(null), 5000);
      return;
    }

    if (!user) {
      setSubmitMessage({
        type: 'error',
        message: 'You must be logged in to create a course'
      });
      setTimeout(() => setSubmitMessage(null), 5000);
      return;
    }

    setUploading(true);

    try {
      // Upload image with better error handling
      const imageStorageRef = ref(storage, `courses/images/${Date.now()}-${image.name}`);
      const imageUploadTask = uploadBytesResumable(imageStorageRef, image);

      // Upload video with better error handling
      const videoStorageRef = ref(storage, `courses/videos/${Date.now()}-${video.name}`);
      const videoUploadTask = uploadBytesResumable(videoStorageRef, video);

      // Track upload progress
      imageUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
        const progressValue = (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
        setProgress(progressValue);
        console.log(`Image upload: ${progressValue}%`);
      });

      videoUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
        const progressValue = 50 + (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
        setProgress(progressValue);
        console.log(`Video upload: ${progressValue}%`);
      });

      // Wait for both uploads to complete
      const [imageSnapshot, videoSnapshot] = await Promise.all([
        imageUploadTask,
        videoUploadTask,
      ]);

      const imageDownloadURL = await getDownloadURL(imageSnapshot.ref);
      const videoDownloadURL = await getDownloadURL(videoSnapshot.ref);

      // Convert chapters to sections format for backward compatibility
      const sectionsForFirebase = convertChaptersToSections(chapters);

      // Create course preview object - FIXED: Remove undefined values
      const coursePreview: any = {
        type: 'video',
        title: `${title} - Course Preview`,
        url: videoDownloadURL,
        // Completely omit duration field - don't set it at all
      };

      // Debug: Log the coursePreview object to check for undefined values
      console.log('Course Preview Object:', JSON.stringify(coursePreview, null, 2));

      // Create course data matching your ICourse interface
      const courseData: any = {
        instructorId: user.uid,
        instructorName: user.displayName || user.email || 'Unknown Instructor',
        title,
        description,
        category: selectCategory,
        level: level as 'Beginner' | 'Intermediate' | 'Advanced',
        image: imageDownloadURL,
        coursePreview,
        price: parseFloat(price.toString()) || 0,
        status: 'Pending',
        sections: sectionsForFirebase,
        chapters: chapters,
        videoUrl: [videoDownloadURL],
        createdAt: serverTimestamp() as any,
        lastUpdatedAt: serverTimestamp() as any,
        lastUpdatedBy: 'instructor',
        enrolledStudents: [],
        thumbnails: [imageDownloadURL],
      };

      // Debug: Log the entire course data to check for undefined values
      console.log('Course Data before cleaning:', JSON.stringify(courseData, null, 2));

      // More aggressive cleaning - remove ALL undefined values recursively
      const cleanObjectRecursively = (obj: any): any => {
        if (Array.isArray(obj)) {
          return obj.map(item => cleanObjectRecursively(item));
        } else if (obj !== null && typeof obj === 'object') {
          const cleaned: any = {};
          Object.keys(obj).forEach(key => {
            const value = obj[key];
            if (value !== undefined) {
              cleaned[key] = cleanObjectRecursively(value);
            }
          });
          return cleaned;
        }
        return obj;
      };

      const cleanedCourseData = cleanObjectRecursively(courseData);
      
      // Debug: Log the cleaned data
      console.log('Cleaned Course Data:', JSON.stringify(cleanedCourseData, null, 2));

      await addDoc(collection(db, 'courses'), cleanedCourseData);

      console.log('Course submitted for approval');
      setUploading(false);
      setProgress(100);

      setSubmitMessage({
        type: 'success',
        message: 'Course submitted successfully! It will be visible to students once approved by an admin.'
      });

      // Reset fields and clean up preview URLs
      setTitle('');
      setDescription('');
      setImage(null);
      setVideo(null);
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (videoPreview) URL.revokeObjectURL(videoPreview);
      setImagePreview(null);
      setVideoPreview(null);
      setPrice(0);
      setSelectedCategory('');
      setLevel('');
      setChapters([]);

      setTimeout(() => {
        setSubmitMessage(null);
        setProgress(0);
      }, 5000);

    } catch (error) {
      console.error('Upload error:', error);
      setUploading(false);
      setSubmitMessage({
        type: 'error',
        message: 'Failed to submit course. Please try again.'
      });
      setTimeout(() => setSubmitMessage(null), 5000);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Submit Message Notification */}
      {submitMessage && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg border backdrop-blur-sm max-w-md ${submitMessage.type === 'success'
            ? 'bg-green-900/80 border-green-600/50 text-green-100'
            : 'bg-red-900/80 border-red-600/50 text-red-100'
          }`}>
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
            <GoBackButton className="mb-6 bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all duration-200 backdrop-blur-sm">
              ← Back to Courses
            </GoBackButton>

            <div className="text-center space-y-4">
              <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/20 rounded-full text-blue-300 text-sm font-medium backdrop-blur-sm">
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                Course Creator
              </div>
              <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Create New Course
              </h1>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                Build engaging learning experiences. Your course will be reviewed by our team before going live.
              </p>
            </div>
          </div>

          {/* Main Form */}
          <form onSubmit={handleUpload} className="space-y-8">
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

                {/* Price */}
                <div className="space-y-2">
                  <Label htmlFor="price" className="text-slate-300 font-medium">Course Price *</Label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-lg font-medium">$</span>
                    <Input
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
                  <Select
                    value={selectCategory}
                    onValueChange={handleSelectChange}
                    required
                  >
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
                  <Select
                    value={level}
                    onValueChange={handleLevelChange}
                    required
                  >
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
                  <Label className="text-slate-300 font-medium">Course Thumbnail *</Label>
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleChange(e, 'image')}
                      required
                      className="hidden"
                      id="image-upload"
                    />
                    <label
                      htmlFor="image-upload"
                      className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${imagePreview ? 'h-48' : 'h-32'
                        }`}
                    >
                      {imagePreview ? (
                        <div className="relative w-full h-full">
                          <Image
                            width={100}
                            height={100}
                            src={imagePreview}
                            alt="Course thumbnail preview"
                            className="w-full h-full object-cover rounded-lg"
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
                  {image && <p className="text-xs text-slate-400">Selected: {image.name}</p>}
                </div>

                {/* Video Upload with Preview */}
                <div className="space-y-3">
                  <Label className="text-slate-300 font-medium">Course Preview Video *</Label>
                  <div className="relative">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => handleChange(e, 'video')}
                      required
                      className="hidden"
                      id="video-upload"
                    />
                    <label
                      htmlFor="video-upload"
                      className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${videoPreview ? 'h-48' : 'h-32'
                        }`}
                    >
                      {videoPreview ? (
                        <div className="relative w-full h-full">
                          <video
                            src={videoPreview}
                            className="w-full h-full object-cover rounded-lg"
                            controls
                            preload="metadata"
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
                  {video && <p className="text-xs text-slate-400">Selected: {video.name}</p>}
                </div>
              </div>
            </div>

            {/* Course Structure - Using consistent chapters/sections */}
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
              <CreateCourseSections chapters={chapters} setChapters={setChapters} />
            </div>

            {/* Submit Button */}
            <div className="flex justify-center pt-4">
              <button
                type="submit"
                disabled={uploading}
                className="group relative px-8 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 hover:from-blue-500 hover:via-purple-500 hover:to-blue-500 text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-48"
              >
                {uploading && (
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 rounded-xl">
                    <div
                      className="h-full bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 rounded-xl transition-all duration-300 flex items-center justify-center"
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
                      Uploading {progress.toFixed(0)}%
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      Submit for Review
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

export default CreateCourse;


// 'use client';
//
// import { ChangeEvent, FC, useState } from 'react';
// import {
//   ref,
//   uploadBytesResumable,
//   getDownloadURL,
//   UploadTaskSnapshot,
// } from 'firebase/storage';
// import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
// import { db, storage } from '@/lib/firebaseConfig';
// import { useAuth } from '@/context/AuthContext';
//
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue
// } from '@/components/ui/select';
// import { GoBackButton } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import CreateCourseSections from './CourseSections';
// import Image from 'next/image';
//
//
// const CreateCourse: FC = () => {
//   const { user } = useAuth();
//
//   const options = [
//     { value: 'web', label: 'Web Development' },
//     { value: 'app', label: 'Mobile Development' },
//     { value: 'graphics', label: 'Graphic Design' },
//     { value: 'ai', label: 'Artificial Intelligence' },
//     { value: 'data', label: 'Data Science' },
//     { value: 'cybersecurity', label: 'Cybersecurity' },
//   ];
//
//   const levelOptions = [
//     { value: 'Beginner', label: 'Beginner' },
//     { value: 'Intermediate', label: 'Intermediate' },
//     { value: 'Advanced', label: 'Advanced' },
//   ];
//
//   const [title, setTitle] = useState('');
//   const [description, setDescription] = useState('');
//   const [image, setImage] = useState<File | null>(null);
//   const [imagePreview, setImagePreview] = useState<string | null>(null);
//   const [video, setVideo] = useState<File | null>(null);
//   const [videoPreview, setVideoPreview] = useState<string | null>(null);
//   const [price, setPrice] = useState<number>(0);
//   const [selectCategory, setSelectedCategory] = useState('');
//   const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | ''>('');
//   const [uploading, setUploading] = useState(false);
//   const [progress, setProgress] = useState(0);
//   const [chapters, setChapters] = useState<IChapter[]>([]);
//   const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error', message: string } | null>(null);
//
//   const handleChange = (
//     e: ChangeEvent<HTMLInputElement>,
//     type: 'image' | 'video',
//   ) => {
//     if (e.target.files && e.target.files[0]) {
//       const file = e.target.files[0];
//
//       if (type === 'image') {
//         setImage(file);
//         const previewUrl = URL.createObjectURL(file);
//         setImagePreview(previewUrl);
//       } else {
//         setVideo(file);
//         const previewUrl = URL.createObjectURL(file);
//         setVideoPreview(previewUrl);
//       }
//     }
//   };
//
//   const handleSelectChange = (value: string) => {
//     setSelectedCategory(value);
//     console.log('Selected:', value);
//   };
//
//   const handleLevelChange = (value: string) => {
//     setLevel(value as 'Beginner' | 'Intermediate' | 'Advanced');
//   };
//
//   // Convert chapters structure to flat sections array for backward compatibility
//   const convertChaptersToSections = (chapters: IChapter[]): ISection[] => {
//     const sections: ISection[] = [];
//
//     chapters.forEach((chapter) => {
//       // Add all sections from each chapter to the flat array
//       chapter.sections.forEach((section) => {
//         sections.push({
//           ...section,
//           // Add chapter reference for context
//           title: `${chapter.title} - ${section.title}`,
//           description: section.description || `Part of chapter: ${chapter.title}`,
//         });
//       });
//     });
//
//     return sections;
//   };
//
//   const handleUpload = async (e: React.FormEvent) => {
//     e.preventDefault();
//
//     if (!image || !video || !title || !description || !selectCategory || !level) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'Please provide all required fields including level and category'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     if (!user) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'You must be logged in to create a course'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     setUploading(true);
//
//     try {
//       // Upload image with better error handling
//       const imageStorageRef = ref(storage, `courses/images/${Date.now()}-${image.name}`);
//       const imageUploadTask = uploadBytesResumable(imageStorageRef, image);
//
//       // Upload video with better error handling
//       const videoStorageRef = ref(storage, `courses/videos/${Date.now()}-${video.name}`);
//       const videoUploadTask = uploadBytesResumable(videoStorageRef, video);
//
//       // Track upload progress
//       imageUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Image upload: ${progressValue}%`);
//       });
//
//       videoUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = 50 + (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Video upload: ${progressValue}%`);
//       });
//
//       // Wait for both uploads to complete
//       const [imageSnapshot, videoSnapshot] = await Promise.all([
//         imageUploadTask,
//         videoUploadTask,
//       ]);
//
//       const imageDownloadURL = await getDownloadURL(imageSnapshot.ref);
//       const videoDownloadURL = await getDownloadURL(videoSnapshot.ref);
//
//       // Convert chapters to sections format for backward compatibility
//       const sectionsForFirebase = convertChaptersToSections(chapters);
//
//       // Create course preview object
//       const coursePreview: ICoursePreview = {
//         type: 'video',
//         title: `${title} - Course Preview`,
//         url: videoDownloadURL,
//         duration: undefined // You can add duration extraction logic if needed
//       };
//
//       // Create course data matching your ICourse interface
//       const courseData: Omit<ICourse, 'id'> = {
//         instructorId: user.uid,
//         instructorName: user.displayName || user.email || 'Unknown Instructor',
//         title,
//         description,
//         category: selectCategory,
//         level: level as 'Beginner' | 'Intermediate' | 'Advanced',
//         image: imageDownloadURL,
//         coursePreview,
//         price: parseFloat(price.toString()) || 0,
//         status: 'Pending',
//         sections: sectionsForFirebase,
//         chapters: chapters,
//         videoUrl: [videoDownloadURL], // Fixed: matches your interface
//         createdAt: serverTimestamp() as any,
//         lastUpdatedAt: serverTimestamp() as any,
//         lastUpdatedBy: 'instructor',
//         enrollments: [],
//         thumbnails: [imageDownloadURL], // Use main image as thumbnail
//       };
//
//       await addDoc(collection(db, 'courses'), courseData);
//
//       console.log('Course submitted for approval');
//       setUploading(false);
//       setProgress(100);
//
//       setSubmitMessage({
//         type: 'success',
//         message: 'Course submitted successfully! It will be visible to students once approved by an admin.'
//       });
//
//       // Reset fields and clean up preview URLs
//       setTitle('');
//       setDescription('');
//       setImage(null);
//       setVideo(null);
//       if (imagePreview) URL.revokeObjectURL(imagePreview);
//       if (videoPreview) URL.revokeObjectURL(videoPreview);
//       setImagePreview(null);
//       setVideoPreview(null);
//       setPrice(0);
//       setSelectedCategory('');
//       setLevel('');
//       setChapters([]);
//
//       setTimeout(() => {
//         setSubmitMessage(null);
//         setProgress(0);
//       }, 5000);
//
//     } catch (error) {
//       console.error('Upload error:', error);
//       setUploading(false);
//       setSubmitMessage({
//         type: 'error',
//         message: 'Failed to submit course. Please try again.'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//     }
//   };
//
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
//       {/* Submit Message Notification */}
//       {submitMessage && (
//         <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg border backdrop-blur-sm max-w-md ${submitMessage.type === 'success'
//             ? 'bg-green-900/80 border-green-600/50 text-green-100'
//             : 'bg-red-900/80 border-red-600/50 text-red-100'
//           }`}>
//           <div className="flex items-start gap-3">
//             {submitMessage.type === 'success' ? (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
//               </svg>
//             ) : (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//               </svg>
//             )}
//             <p className="text-sm font-medium">{submitMessage.message}</p>
//           </div>
//         </div>
//       )}
//
//       {/* Animated background elements */}
//       <div className="fixed inset-0 overflow-hidden pointer-events-none">
//         <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
//         <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
//         <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
//       </div>
//
//       <div className="relative z-10 container mx-auto px-4 py-8 lg:px-8">
//         <div className="max-w-5xl mx-auto">
//           {/* Header Section */}
//           <div className="mb-8">
//             <GoBackButton className="mb-6 bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all duration-200 backdrop-blur-sm">
//               ← Back to Courses
//             </GoBackButton>
//
//             <div className="text-center space-y-4">
//               <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/20 rounded-full text-blue-300 text-sm font-medium backdrop-blur-sm">
//                 <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
//                   <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
//                 </svg>
//                 Course Creator
//               </div>
//               <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
//                 Create New Course
//               </h1>
//               <p className="text-slate-400 text-lg max-w-2xl mx-auto">
//                 Build engaging learning experiences. Your course will be reviewed by our team before going live.
//               </p>
//             </div>
//           </div>
//
//           {/* Main Form */}
//           <form onSubmit={handleUpload} className="space-y-8">
//             {/* Course Details Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5zm3 3a1 1 0 011-1h1a1 1 0 110 2H8a1 1 0 01-1-1zm3 0a1 1 0 011-1h3a1 1 0 110 2h-3a1 1 0 01-1-1z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Information</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Title */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="title" className="text-slate-300 font-medium">Course Title *</Label>
//                   <Input
//                     type="text"
//                     id="title"
//                     placeholder="Enter an engaging course title..."
//                     value={title}
//                     onChange={(e) => setTitle(e.target.value)}
//                     required
//                     className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 text-lg transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Description */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="description" className="text-slate-300 font-medium">Course Description *</Label>
//                   <textarea
//                     id="description"
//                     placeholder="Describe what students will learn in this course..."
//                     value={description}
//                     onChange={(e) => setDescription(e.target.value)}
//                     required
//                     className="w-full h-32 p-4 bg-slate-800/50 border border-slate-700/50 text-white placeholder:text-slate-500 rounded-lg resize-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Price */}
//                 <div className="space-y-2">
//                   <Label htmlFor="price" className="text-slate-300 font-medium">Course Price *</Label>
//                   <div className="relative">
//                     <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-lg font-medium">$</span>
//                     <Input
//                       type="number"
//                       placeholder="0.00"
//                       value={price}
//                       onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
//                       required
//                       min="0"
//                       step="0.01"
//                       className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 pl-8 text-lg transition-all duration-200"
//                     />
//                   </div>
//                 </div>
//
//                 {/* Category */}
//                 <div className="space-y-2">
//                   <Label htmlFor="category" className="text-slate-300 font-medium">Category *</Label>
//                   <Select
//                     value={selectCategory}
//                     onValueChange={handleSelectChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select a category..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {options.map((option) => (
//                         <SelectItem
//                           key={option.value}
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//
//                 {/* Level */}
//                 <div className="space-y-2">
//                   <Label htmlFor="level" className="text-slate-300 font-medium">Difficulty Level *</Label>
//                   <Select
//                     value={level}
//                     onValueChange={handleLevelChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select difficulty level..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {levelOptions.map((option) => (
//                         <SelectItem
//                           key={option.value}
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//               </div>
//             </div>
//
//             {/* Media Upload Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Media</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Image Upload with Preview */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Thumbnail *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="image/*"
//                       onChange={(e) => handleChange(e, 'image')}
//                       required
//                       className="hidden"
//                       id="image-upload"
//                     />
//                     <label
//                       htmlFor="image-upload"
//                       className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${imagePreview ? 'h-48' : 'h-32'
//                         }`}
//                     >
//                       {imagePreview ? (
//                         <div className="relative w-full h-full">
//                           <Image
//                             width={100}
//                             height={100}
//                             src={imagePreview}
//                             alt="Course thumbnail preview"
//                             className="w-full h-full object-cover rounded-lg"
//                           />
//                           <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center">
//                             <p className="text-white text-sm font-medium">Click to change image</p>
//                           </div>
//                         </div>
//                       ) : (
//                         <>
//                           <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
//                           </svg>
//                           <p className="text-slate-400 group-hover:text-blue-400 text-sm mt-2 transition-colors">
//                             Click to upload image
//                           </p>
//                         </>
//                       )}
//                     </label>
//                   </div>
//                   {image && <p className="text-xs text-slate-400">Selected: {image.name}</p>}
//                 </div>
//
//                 {/* Video Upload with Preview */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Preview Video *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="video/*"
//                       onChange={(e) => handleChange(e, 'video')}
//                       required
//                       className="hidden"
//                       id="video-upload"
//                     />
//                     <label
//                       htmlFor="video-upload"
//                       className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${videoPreview ? 'h-48' : 'h-32'
//                         }`}
//                     >
//                       {videoPreview ? (
//                         <div className="relative w-full h-full">
//                           <video
//                             src={videoPreview}
//                             className="w-full h-full object-cover rounded-lg"
//                             controls
//                             preload="metadata"
//                           />
//                           <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center pointer-events-none">
//                             <p className="text-white text-sm font-medium">Click to change video</p>
//                           </div>
//                         </div>
//                       ) : (
//                         <>
//                           <svg className="w-8 h-8 text-slate-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
//                           </svg>
//                           <p className="text-slate-400 group-hover:text-green-400 text-sm mt-2 transition-colors">
//                             Click to upload video
//                           </p>
//                         </>
//                       )}
//                     </label>
//                   </div>
//                   {video && <p className="text-xs text-slate-400">Selected: {video.name}</p>}
//                 </div>
//               </div>
//             </div>
//
//             {/* Course Structure - Using consistent chapters/sections */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Curriculum</h2>
//               </div>
//               <CreateCourseSections chapters={chapters} setChapters={setChapters} />
//             </div>
//
//             {/* Submit Button */}
//             <div className="flex justify-center pt-4">
//               <button
//                 type="submit"
//                 disabled={uploading}
//                 className="group relative px-8 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 hover:from-blue-500 hover:via-purple-500 hover:to-blue-500 text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-48"
//               >
//                 {uploading && (
//                   <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 rounded-xl">
//                     <div
//                       className="h-full bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 rounded-xl transition-all duration-300 flex items-center justify-center"
//                       style={{ width: `${progress}%` }}
//                     />
//                   </div>
//                 )}
//                 <span className="relative flex items-center justify-center">
//                   {uploading ? (
//                     <>
//                       <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                       </svg>
//                       Uploading {progress.toFixed(0)}%
//                     </>
//                   ) : (
//                     <>
//                       <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
//                       </svg>
//                       Submit for Review
//                     </>
//                   )}
//                 </span>
//               </button>
//             </div>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// };
//
// export default CreateCourse;

// 'use client';
//
// import { ChangeEvent, FC, useState } from 'react';
// import {
//   ref,
//   uploadBytesResumable,
//   getDownloadURL,
//   UploadTaskSnapshot,
// } from 'firebase/storage';
// import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
// import { db, storage } from '@/lib/firebaseConfig';
// import { useAuth } from '@/context/AuthContext';
//
// import { 
//   Select, 
//   SelectContent, 
//   SelectItem, 
//   SelectTrigger, 
//   SelectValue 
// } from '@/components/ui/select';
// import { GoBackButton } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import CourseSections from './CourseSections'; // Import the consistent component
//
// // Updated interfaces to match your ICourse
// interface IEnrollment {
//   userId: string;
//   enrolledAt: string;
//   progress?: number;
// }
//
// const AddCourse: FC = () => {
//   const { user } = useAuth();
//   
//   const options = [
//     { value: 'web', label: 'Web Development' },
//     { value: 'app', label: 'Mobile Development' },
//     { value: 'graphics', label: 'Graphic Design' },
//     { value: 'ai', label: 'Artificial Intelligence' },
//     { value: 'data', label: 'Data Science' },
//     { value: 'cybersecurity', label: 'Cybersecurity' },
//   ];
//
//   const levelOptions = [
//     { value: 'Beginner', label: 'Beginner' },
//     { value: 'Intermediate', label: 'Intermediate' },
//     { value: 'Advanced', label: 'Advanced' },
//   ];
//
//   const [title, setTitle] = useState('');
//   const [description, setDescription] = useState('');
//   const [image, setImage] = useState<File | null>(null);
//   const [imagePreview, setImagePreview] = useState<string | null>(null);
//   const [video, setVideo] = useState<File | null>(null);
//   const [videoPreview, setVideoPreview] = useState<string | null>(null);
//   const [price, setPrice] = useState<number>(0);
//   const [selectCategory, setSelectedCategory] = useState('');
//   const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | ''>('');
//   const [uploading, setUploading] = useState(false);
//   const [progress, setProgress] = useState(0);
//   const [chapters, setChapters] = useState<IChapter[]>([]); // Changed from sections to chapters
//   const [submitMessage, setSubmitMessage] = useState<{type: 'success' | 'error', message: string} | null>(null);
//
//   const handleChange = (
//     e: ChangeEvent<HTMLInputElement>,
//     type: 'image' | 'video',
//   ) => {
//     if (e.target.files && e.target.files[0]) {
//       const file = e.target.files[0];
//       
//       if (type === 'image') {
//         setImage(file);
//         const previewUrl = URL.createObjectURL(file);
//         setImagePreview(previewUrl);
//       } else {
//         setVideo(file);
//         const previewUrl = URL.createObjectURL(file);
//         setVideoPreview(previewUrl);
//       }
//     }
//   };
//
//   const handleSelectChange = (value: string) => {
//     setSelectedCategory(value);
//     console.log('Selected:', value);
//   };
//
//   const handleLevelChange = (value: string) => {
//     setLevel(value as 'Beginner' | 'Intermediate' | 'Advanced');
//   };
//
//   // Convert chapters structure to sections for Firebase storage (backward compatibility)
//   const convertChaptersToSections = (chapters: IChapter[]) => {
//     const sections: any[] = [];
//     
//     chapters.forEach((chapter, chapterIndex) => {
//       // Add chapter as a section header
//       sections.push({
//         id: chapter.id,
//         type: 'chapter',
//         title: chapter.title,
//         description: chapter.description,
//         order: chapterIndex + 1,
//         isChapter: true,
//       });
//
//       // Add all sections under this chapter
//       chapter.sections.forEach((section, sectionIndex) => {
//         sections.push({
//           id: section.id,
//           type: 'section',
//           title: section.title,
//           description: section.description,
//           chapterId: chapter.id,
//           chapterTitle: chapter.title,
//           order: sectionIndex + 1,
//           learningMaterials: section.learningMaterials,
//           isChapter: false,
//         });
//       });
//     });
//
//     return sections;
//   };
//
//   const handleUpload = async (e: React.FormEvent) => {
//     e.preventDefault();
//
//     if (!image || !video || !title || !description || !selectCategory || !level) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'Please provide all required fields including level and category'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     if (!user) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'You must be logged in to create a course'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     setUploading(true);
//
//     try {
//       // Upload image with better error handling
//       const imageStorageRef = ref(storage, `courses/images/${Date.now()}-${image.name}`);
//       const imageUploadTask = uploadBytesResumable(imageStorageRef, image);
//
//       // Upload video with better error handling
//       const videoStorageRef = ref(storage, `courses/videos/${Date.now()}-${video.name}`);
//       const videoUploadTask = uploadBytesResumable(videoStorageRef, video);
//
//       // Track upload progress
//       imageUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Image upload: ${progressValue}%`);
//       });
//
//       videoUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = 50 + (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Video upload: ${progressValue}%`);
//       });
//
//       // Wait for both uploads to complete
//       const [imageSnapshot, videoSnapshot] = await Promise.all([
//         imageUploadTask,
//         videoUploadTask,
//       ]);
//
//       const imageDownloadURL = await getDownloadURL(imageSnapshot.ref);
//       const videoDownloadURL = await getDownloadURL(videoSnapshot.ref);
//
//       // Convert chapters to sections format for Firebase compatibility
//       const sectionsForFirebase = convertChaptersToSections(chapters);
//
//       // Create course data matching your ICourse interface
//       const courseData = {
//         instructorId: user.uid,
//         instructorName: user.displayName || user.email || 'Unknown Instructor',
//         title,
//         description,
//         category: selectCategory,
//         level: level as 'Beginner' | 'Intermediate' | 'Advanced',
//         image: imageDownloadURL,
//         price: parseFloat(price.toString()) || 0,
//         status: 'Pending' as const,
//         sections: sectionsForFirebase, // Store converted sections
//         chapters: chapters, // Also store original chapters structure
//         vodeoUrl: [videoDownloadURL], // Fixed: matches your interface
//         createdAt: serverTimestamp(),
//         lastUpdatedAt: serverTimestamp(),
//         lastUpdatedBy: 'instructor' as const,
//         enrollments: [] as IEnrollment[],
//       };
//
//       await addDoc(collection(db, 'courses'), courseData);
//
//       console.log('Course submitted for approval');
//       setUploading(false);
//       setProgress(100);
//
//       setSubmitMessage({
//         type: 'success',
//         message: 'Course submitted successfully! It will be visible to students once approved by an admin.'
//       });
//
//       // Reset fields and clean up preview URLs
//       setTitle('');
//       setDescription('');
//       setImage(null);
//       setVideo(null);
//       if (imagePreview) URL.revokeObjectURL(imagePreview);
//       if (videoPreview) URL.revokeObjectURL(videoPreview);
//       setImagePreview(null);
//       setVideoPreview(null);
//       setPrice(0);
//       setSelectedCategory('');
//       setLevel('');
//       setChapters([]);
//
//       setTimeout(() => {
//         setSubmitMessage(null);
//         setProgress(0);
//       }, 5000);
//
//     } catch (error) {
//       console.error('Upload error:', error);
//       setUploading(false);
//       setSubmitMessage({
//         type: 'error',
//         message: 'Failed to submit course. Please try again.'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//     }
//   };
//
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
//       {/* Submit Message Notification */}
//       {submitMessage && (
//         <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg border backdrop-blur-sm max-w-md ${
//           submitMessage.type === 'success' 
//             ? 'bg-green-900/80 border-green-600/50 text-green-100' 
//             : 'bg-red-900/80 border-red-600/50 text-red-100'
//         }`}>
//           <div className="flex items-start gap-3">
//             {submitMessage.type === 'success' ? (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
//               </svg>
//             ) : (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//               </svg>
//             )}
//             <p className="text-sm font-medium">{submitMessage.message}</p>
//           </div>
//         </div>
//       )}
//
//       {/* Animated background elements */}
//       <div className="fixed inset-0 overflow-hidden pointer-events-none">
//         <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
//         <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
//         <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
//       </div>
//
//       <div className="relative z-10 container mx-auto px-4 py-8 lg:px-8">
//         <div className="max-w-5xl mx-auto">
//           {/* Header Section */}
//           <div className="mb-8">
//             <GoBackButton className="mb-6 bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all duration-200 backdrop-blur-sm">
//               ← Back to Courses
//             </GoBackButton>
//             
//             <div className="text-center space-y-4">
//               <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/20 rounded-full text-blue-300 text-sm font-medium backdrop-blur-sm">
//                 <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
//                   <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
//                 </svg>
//                 Course Creator
//               </div>
//               <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
//                 Create New Course
//               </h1>
//               <p className="text-slate-400 text-lg max-w-2xl mx-auto">
//                 Build engaging learning experiences. Your course will be reviewed by our team before going live.
//               </p>
//             </div>
//           </div>
//
//           {/* Main Form */}
//           <form onSubmit={handleUpload} className="space-y-8">
//             {/* Course Details Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5zm3 3a1 1 0 011-1h1a1 1 0 110 2H8a1 1 0 01-1-1zm3 0a1 1 0 011-1h3a1 1 0 110 2h-3a1 1 0 01-1-1z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Information</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Title */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="title" className="text-slate-300 font-medium">Course Title *</Label>
//                   <Input
//                     type="text"
//                     id="title"
//                     placeholder="Enter an engaging course title..."
//                     value={title}
//                     onChange={(e) => setTitle(e.target.value)}
//                     required
//                     className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 text-lg transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Description */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="description" className="text-slate-300 font-medium">Course Description *</Label>
//                   <textarea
//                     id="description"
//                     placeholder="Describe what students will learn in this course..."
//                     value={description}
//                     onChange={(e) => setDescription(e.target.value)}
//                     required
//                     className="w-full h-32 p-4 bg-slate-800/50 border border-slate-700/50 text-white placeholder:text-slate-500 rounded-lg resize-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Price */}
//                 <div className="space-y-2">
//                   <Label htmlFor="price" className="text-slate-300 font-medium">Course Price *</Label>
//                   <div className="relative">
//                     <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-lg font-medium">$</span>
//                     <Input
//                       type="number"
//                       placeholder="0.00"
//                       value={price}
//                       onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
//                       required
//                       min="0"
//                       step="0.01"
//                       className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 pl-8 text-lg transition-all duration-200"
//                     />
//                   </div>
//                 </div>
//
//                 {/* Category */}
//                 <div className="space-y-2">
//                   <Label htmlFor="category" className="text-slate-300 font-medium">Category *</Label>
//                   <Select
//                     value={selectCategory}
//                     onValueChange={handleSelectChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select a category..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {options.map((option) => (
//                         <SelectItem 
//                           key={option.value} 
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//
//                 {/* Level */}
//                 <div className="space-y-2">
//                   <Label htmlFor="level" className="text-slate-300 font-medium">Difficulty Level *</Label>
//                   <Select
//                     value={level}
//                     onValueChange={handleLevelChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select difficulty level..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {levelOptions.map((option) => (
//                         <SelectItem 
//                           key={option.value} 
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//               </div>
//             </div>
//
//             {/* Media Upload Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Media</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Image Upload with Preview */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Thumbnail *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="image/*"
//                       onChange={(e) => handleChange(e, 'image')}
//                       required
//                       className="hidden"
//                       id="image-upload"
//                     />
//                     <label
//                       htmlFor="image-upload"
//                       className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${
//                         imagePreview ? 'h-48' : 'h-32'
//                       }`}
//                     >
//                       {imagePreview ? (
//                         <div className="relative w-full h-full">
//                           <img
//                             src={imagePreview}
//                             alt="Course thumbnail preview"
//                             className="w-full h-full object-cover rounded-lg"
//                           />
//                           <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center">
//                             <p className="text-white text-sm font-medium">Click to change image</p>
//                           </div>
//                         </div>
//                       ) : (
//                         <>
//                           <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
//                           </svg>
//                           <p className="text-slate-400 group-hover:text-blue-400 text-sm mt-2 transition-colors">
//                             Click to upload image
//                           </p>
//                         </>
//                       )}
//                     </label>
//                   </div>
//                   {image && <p className="text-xs text-slate-400">Selected: {image.name}</p>}
//                 </div>
//
//                 {/* Video Upload with Preview */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Preview Video *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="video/*"
//                       onChange={(e) => handleChange(e, 'video')}
//                       required
//                       className="hidden"
//                       id="video-upload"
//                     />
//                     <label
//                       htmlFor="video-upload"
//                       className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${
//                         videoPreview ? 'h-48' : 'h-32'
//                       }`}
//                     >
//                       {videoPreview ? (
//                         <div className="relative w-full h-full">
//                           <video
//                             src={videoPreview}
//                             className="w-full h-full object-cover rounded-lg"
//                             controls
//                             preload="metadata"
//                           />
//                           <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center pointer-events-none">
//                             <p className="text-white text-sm font-medium">Click to change video</p>
//                           </div>
//                         </div>
//                       ) : (
//                         <>
//                           <svg className="w-8 h-8 text-slate-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
//                           </svg>
//                           <p className="text-slate-400 group-hover:text-green-400 text-sm mt-2 transition-colors">
//                             Click to upload video
//                           </p>
//                         </>
//                       )}
//                     </label>
//                   </div>
//                   {video && <p className="text-xs text-slate-400">Selected: {video.name}</p>}
//                 </div>
//               </div>
//             </div>
//
//             {/* Course Structure - Using consistent chapters/sections */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Curriculum</h2>
//               </div>
//               <CourseSections chapters={chapters} setChapters={setChapters} />
//             </div>
//
//             {/* Submit Button */}
//             <div className="flex justify-center pt-4">
//               <button
//                 type="submit"
//                 disabled={uploading}
//                 className="group relative px-8 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 hover:from-blue-500 hover:via-purple-500 hover:to-blue-500 text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-48"
//               >
//                 {uploading && (
//                   <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 rounded-xl">
//                     <div 
//                       className="h-full bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 rounded-xl transition-all duration-300 flex items-center justify-center"
//                       style={{ width: `${progress}%` }}
//                     />
//                   </div>
//                 )}
//                 <span className="relative flex items-center justify-center">
//                   {uploading ? (
//                     <>
//                       <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                       </svg>
//                       Uploading {progress.toFixed(0)}%
//                     </>
//                   ) : (
//                     <>
//                       <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
//                       </svg>
//                       Submit for Review
//                     </>
//                   )}
//                 </span>
//               </button>
//             </div>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// };
//
// export default AddCourse;
//
// 'use client';
//
// import { ChangeEvent, FC, useState } from 'react';
// import {
//   ref,
//   uploadBytesResumable,
//   getDownloadURL,
//   UploadTaskSnapshot,
// } from 'firebase/storage';
// import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
// import { db, storage } from '@/lib/firebaseConfig';
// import { useAuth } from '@/context/AuthContext';
//
// import { 
//   Select, 
//   SelectContent, 
//   SelectItem, 
//   SelectTrigger, 
//   SelectValue 
// } from '@/components/ui/select';
// import { GoBackButton } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import CourseSections from '@/components/CourseSections';
//
// // Define interfaces to match your ICourse interface
// interface ISection {
//   id: string;
//   title: string;
//   // Add other section properties as needed
// }
//
// interface IEnrollment {
//   userId: string;
//   enrolledAt: string;
//   // Add other enrollment properties as needed
// }
//
// const AddCourse: FC = () => {
//   const { user } = useAuth();
//   
//   const options = [
//     { value: 'web', label: 'Web Development' },
//     { value: 'app', label: 'Mobile Development' },
//     { value: 'graphics', label: 'Graphic Design' },
//     { value: 'ai', label: 'Artificial Intelligence' },
//     { value: 'data', label: 'Data Science' },
//     { value: 'cybersecurity', label: 'Cybersecurity' },
//   ];
//
//   const levelOptions = [
//     { value: 'Beginner', label: 'Beginner' },
//     { value: 'Intermediate', label: 'Intermediate' },
//     { value: 'Advanced', label: 'Advanced' },
//   ];
//
//   const [title, setTitle] = useState('');
//   const [description, setDescription] = useState('');
//   const [image, setImage] = useState<File | null>(null);
//   const [imagePreview, setImagePreview] = useState<string | null>(null); // Add image preview state
//   const [video, setVideo] = useState<File | null>(null);
//   const [videoPreview, setVideoPreview] = useState<string | null>(null); // Add video preview state
//   const [price, setPrice] = useState<number>(0); // Fixed type from any to number
//   const [selectCategory, setSelectedCategory] = useState('');
//   const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | ''>(''); // Properly typed
//   const [uploading, setUploading] = useState(false);
//   const [progress, setProgress] = useState(0);
//   const [sections, setSections] = useState<ISection[]>([]);
//   const [submitMessage, setSubmitMessage] = useState<{type: 'success' | 'error', message: string} | null>(null);
//
//   const handleChange = (
//     e: ChangeEvent<HTMLInputElement>,
//     type: 'image' | 'video',
//   ) => {
//     if (e.target.files && e.target.files[0]) {
//       const file = e.target.files[0];
//       
//       if (type === 'image') {
//         setImage(file);
//         // Create preview URL for real-time display
//         const previewUrl = URL.createObjectURL(file);
//         setImagePreview(previewUrl);
//       } else {
//         setVideo(file);
//         // Create preview URL for video
//         const previewUrl = URL.createObjectURL(file);
//         setVideoPreview(previewUrl);
//       }
//     }
//   };
//
//   const handleSelectChange = (value: string) => {
//     setSelectedCategory(value);
//     console.log('Selected:', value);
//   };
//
//   const handleLevelChange = (value: string) => {
//     setLevel(value as 'Beginner' | 'Intermediate' | 'Advanced');
//   };
//
//   const handleUpload = async (e: React.FormEvent) => {
//     e.preventDefault();
//
//     if (!image || !video || !title || !description || !selectCategory || !level) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'Please provide all required fields including level and category'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     if (!user) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'You must be logged in to create a course'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     setUploading(true);
//
//     try {
//       const imageStorageRef = ref(storage, `courses/images/${Date.now()}-${image.name}`);
//       const imageUploadTask = uploadBytesResumable(imageStorageRef, image);
//
//       const videoStorageRef = ref(storage, `courses/videos/${Date.now()}-${video.name}`);
//       const videoUploadTask = uploadBytesResumable(videoStorageRef, video);
//
//       imageUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Image upload: ${progressValue}%`);
//       });
//
//       videoUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = 50 + (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Video upload: ${progressValue}%`);
//       });
//
//       const [imageSnapshot, videoSnapshot] = await Promise.all([
//         imageUploadTask,
//         videoUploadTask,
//       ]);
//
//       const imageDownloadURL = await getDownloadURL(imageSnapshot.ref);
//       const videoDownloadURL = await getDownloadURL(videoSnapshot.ref);
//
//       // Create course data matching your ICourse interface
//       const courseData = {
//         instructorId: user.uid,
//         instructorName: user.displayName || user.email || 'Unknown Instructor',
//         title,
//         description, // No optional chaining needed since we validate it exists
//         category: selectCategory,
//         level: level as 'Beginner' | 'Intermediate' | 'Advanced',
//         image: imageDownloadURL, // This matches your interface
//         price: parseFloat(price.toString()) || 0,
//         status: 'Pending' as const,
//         sections: sections || [],
//         vodeoUrl: [videoDownloadURL], // Fixed: matches your interface name and array type
//         createdAt: serverTimestamp(),
//         lastUpdatedAt: serverTimestamp(),
//         lastUpdatedBy: 'instructor' as const,
//         enrollments: [] as IEnrollment[], // Properly typed empty array
//       };
//
//       await addDoc(collection(db, 'courses'), courseData);
//
//       console.log('Course submitted for approval');
//       setUploading(false);
//       setProgress(100);
//
//       setSubmitMessage({
//         type: 'success',
//         message: 'Course submitted successfully! It will be visible to students once approved by an admin.'
//       });
//
//       // Reset fields and clean up preview URLs
//       setTitle('');
//       setDescription('');
//       setImage(null);
//       setVideo(null);
//       if (imagePreview) URL.revokeObjectURL(imagePreview);
//       if (videoPreview) URL.revokeObjectURL(videoPreview);
//       setImagePreview(null);
//       setVideoPreview(null);
//       setPrice(0);
//       setSelectedCategory('');
//       setLevel('');
//       setSections([]);
//
//       setTimeout(() => {
//         setSubmitMessage(null);
//         setProgress(0);
//       }, 5000);
//
//     } catch (error) {
//       console.error('Upload error:', error);
//       setUploading(false);
//       setSubmitMessage({
//         type: 'error',
//         message: 'Failed to submit course. Please try again.'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//     }
//   };
//
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
//       {/* Submit Message Notification */}
//       {submitMessage && (
//         <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg border backdrop-blur-sm max-w-md ${
//           submitMessage.type === 'success' 
//             ? 'bg-green-900/80 border-green-600/50 text-green-100' 
//             : 'bg-red-900/80 border-red-600/50 text-red-100'
//         }`}>
//           <div className="flex items-start gap-3">
//             {submitMessage.type === 'success' ? (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
//               </svg>
//             ) : (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//               </svg>
//             )}
//             <p className="text-sm font-medium">{submitMessage.message}</p>
//           </div>
//         </div>
//       )}
//
//       {/* Animated background elements */}
//       <div className="fixed inset-0 overflow-hidden pointer-events-none">
//         <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
//         <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
//         <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
//       </div>
//
//       <div className="relative z-10 container mx-auto px-4 py-8 lg:px-8">
//         <div className="max-w-5xl mx-auto">
//           {/* Header Section */}
//           <div className="mb-8">
//             <GoBackButton className="mb-6 bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all duration-200 backdrop-blur-sm">
//               ← Back to Courses
//             </GoBackButton>
//             
//             <div className="text-center space-y-4">
//               <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/20 rounded-full text-blue-300 text-sm font-medium backdrop-blur-sm">
//                 <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
//                   <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
//                 </svg>
//                 Course Creator
//               </div>
//               <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
//                 Create New Course
//               </h1>
//               <p className="text-slate-400 text-lg max-w-2xl mx-auto">
//                 Build engaging learning experiences. Your course will be reviewed by our team before going live.
//               </p>
//             </div>
//           </div>
//
//           {/* Main Form */}
//           <form onSubmit={handleUpload} className="space-y-8">
//             {/* Course Details Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5zm3 3a1 1 0 011-1h1a1 1 0 110 2H8a1 1 0 01-1-1zm3 0a1 1 0 011-1h3a1 1 0 110 2h-3a1 1 0 01-1-1z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Information</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Title */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="title" className="text-slate-300 font-medium">Course Title *</Label>
//                   <Input
//                     type="text"
//                     id="title"
//                     placeholder="Enter an engaging course title..."
//                     value={title}
//                     onChange={(e) => setTitle(e.target.value)}
//                     required
//                     className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 text-lg transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Description */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="description" className="text-slate-300 font-medium">Course Description *</Label>
//                   <textarea
//                     id="description"
//                     placeholder="Describe what students will learn in this course..."
//                     value={description}
//                     onChange={(e) => setDescription(e.target.value)}
//                     required
//                     className="w-full h-32 p-4 bg-slate-800/50 border border-slate-700/50 text-white placeholder:text-slate-500 rounded-lg resize-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Price */}
//                 <div className="space-y-2">
//                   <Label htmlFor="price" className="text-slate-300 font-medium">Course Price *</Label>
//                   <div className="relative">
//                     <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-lg font-medium">$</span>
//                     <Input
//                       type="number"
//                       placeholder="0.00"
//                       value={price}
//                       onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
//                       required
//                       min="0"
//                       step="0.01"
//                       className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 pl-8 text-lg transition-all duration-200"
//                     />
//                   </div>
//                 </div>
//
//                 {/* Category */}
//                 <div className="space-y-2">
//                   <Label htmlFor="category" className="text-slate-300 font-medium">Category *</Label>
//                   <Select
//                     value={selectCategory}
//                     onValueChange={handleSelectChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select a category..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {options.map((option) => (
//                         <SelectItem 
//                           key={option.value} 
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//
//                 {/* Level */}
//                 <div className="space-y-2">
//                   <Label htmlFor="level" className="text-slate-300 font-medium">Difficulty Level *</Label>
//                   <Select
//                     value={level}
//                     onValueChange={handleLevelChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select difficulty level..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {levelOptions.map((option) => (
//                         <SelectItem 
//                           key={option.value} 
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//               </div>
//             </div>
//
//             {/* Media Upload Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Media</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Image Upload with Preview */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Thumbnail *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="image/*"
//                       onChange={(e) => handleChange(e, 'image')}
//                       required
//                       className="hidden"
//                       id="image-upload"
//                     />
//                     <label
//                       htmlFor="image-upload"
//                       className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${
//                         imagePreview ? 'h-48' : 'h-32'
//                       }`}
//                     >
//                       {imagePreview ? (
//                         <div className="relative w-full h-full">
//                           <img
//                             src={imagePreview}
//                             alt="Course thumbnail preview"
//                             className="w-full h-full object-cover rounded-lg"
//                           />
//                           <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center">
//                             <p className="text-white text-sm font-medium">Click to change image</p>
//                           </div>
//                         </div>
//                       ) : (
//                         <>
//                           <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
//                           </svg>
//                           <p className="text-slate-400 group-hover:text-blue-400 text-sm mt-2 transition-colors">
//                             Click to upload image
//                           </p>
//                         </>
//                       )}
//                     </label>
//                   </div>
//                   {image && <p className="text-xs text-slate-400">Selected: {image.name}</p>}
//                 </div>
//
//                 {/* Video Upload with Preview */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Preview Video *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="video/*"
//                       onChange={(e) => handleChange(e, 'video')}
//                       required
//                       className="hidden"
//                       id="video-upload"
//                     />
//                     <label
//                       htmlFor="video-upload"
//                       className={`flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group ${
//                         videoPreview ? 'h-48' : 'h-32'
//                       }`}
//                     >
//                       {videoPreview ? (
//                         <div className="relative w-full h-full">
//                           <video
//                             src={videoPreview}
//                             className="w-full h-full object-cover rounded-lg"
//                             controls
//                             preload="metadata"
//                           />
//                           <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg flex items-center justify-center pointer-events-none">
//                             <p className="text-white text-sm font-medium">Click to change video</p>
//                           </div>
//                         </div>
//                       ) : (
//                         <>
//                           <svg className="w-8 h-8 text-slate-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
//                           </svg>
//                           <p className="text-slate-400 group-hover:text-green-400 text-sm mt-2 transition-colors">
//                             Click to upload video
//                           </p>
//                         </>
//                       )}
//                     </label>
//                   </div>
//                   {video && <p className="text-xs text-slate-400">Selected: {video.name}</p>}
//                 </div>
//               </div>
//             </div>
//
//             {/* Course Sections */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Curriculum</h2>
//               </div>
//               <CourseSections sections={sections} setSections={setSections} />
//             </div>
//
//             {/* Submit Button */}
//             <div className="flex justify-center pt-4">
//               <button
//                 type="submit"
//                 disabled={uploading}
//                 className="group relative px-8 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 hover:from-blue-500 hover:via-purple-500 hover:to-blue-500 text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-48"
//               >
//                 {uploading && (
//                   <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 rounded-xl">
//                     <div 
//                       className="h-full bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 rounded-xl transition-all duration-300 flex items-center justify-center"
//                       style={{ width: `${progress}%` }}
//                     />
//                   </div>
//                 )}
//                 <span className="relative flex items-center justify-center">
//                   {uploading ? (
//                     <>
//                       <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                       </svg>
//                       Uploading {progress.toFixed(0)}%
//                     </>
//                   ) : (
//                     <>
//                       <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
//                       </svg>
//                       Submit for Review
//                     </>
//                   )}
//                 </span>
//               </button>
//             </div>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// };
//
// export default AddCourse;

// 'use client';
//
// import { ChangeEvent, FC, useState } from 'react';
// import {
//   ref,
//   uploadBytesResumable,
//   getDownloadURL,
//   UploadTaskSnapshot,
// } from 'firebase/storage';
// import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
// import { db, storage } from '@/lib/firebaseConfig';
// import { useAuth } from '@/context/AuthContext'; // Assuming you have auth context
//
// import { 
//   Select, 
//   SelectContent, 
//   SelectItem, 
//   SelectTrigger, 
//   SelectValue 
// } from '@/components/ui/select';
// import { GoBackButton } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import CourseSections from '@/components/CourseSections';
//
// const AddCourse: FC = () => {
//   const { user } = useAuth(); // Get current user from auth context
//   
//   const options = [
//     { value: 'web', label: 'Web Development' },
//     { value: 'app', label: 'Mobile Development' },
//     { value: 'graphics', label: 'Graphic Design' },
//     { value: 'ai', label: 'Artificial Intelligence' },
//     { value: 'data', label: 'Data Science' },
//     { value: 'cybersecurity', label: 'Cybersecurity' },
//   ];
//
//   const levelOptions = [
//     { value: 'Beginner', label: 'Beginner' },
//     { value: 'Intermediate', label: 'Intermediate' },
//     { value: 'Advanced', label: 'Advanced' },
//   ];
//
//   const [title, setTitle] = useState('');
//   const [description, setDescription] = useState('');
//   const [image, setImage] = useState<File | null>(null);
//   const [video, setVideo] = useState<File | null>(null);
//   const [price, setPrice] = useState<any>(0);
//   const [selectCategory, setSelectedCategory] = useState('');
//   const [level, setLevel] = useState('');
//   const [uploading, setUploading] = useState(false);
//   const [progress, setProgress] = useState(0);
//   const [sections, setSections] = useState<any[]>([]);
//   const [submitMessage, setSubmitMessage] = useState<{type: 'success' | 'error', message: string} | null>(null);
//
//   const handleChange = (
//     e: ChangeEvent<HTMLInputElement>,
//     type: 'image' | 'video',
//   ) => {
//     if (e.target.files && e.target.files[0]) {
//       type === 'image' ? setImage(e.target.files[0]) : setVideo(e.target.files[0]);
//     }
//   };
//
//   const handleSelectChange = (value: string) => {
//     setSelectedCategory(value);
//     console.log('Selected:', value);
//   };
//
//   const handleLevelChange = (value: string) => {
//     setLevel(value);
//   };
//
//   const handleUpload = async (e: React.FormEvent) => {
//     e.preventDefault();
//
//     if (!image || !video || !title || !description || !selectCategory || !level) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'Please provide all required fields including level and category'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     if (!user) {
//       setSubmitMessage({
//         type: 'error',
//         message: 'You must be logged in to create a course'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//       return;
//     }
//
//     setUploading(true);
//
//     try {
//       const imageStorageRef = ref(storage, `courses/images/${Date.now()}-${image.name}`);
//       const imageUploadTask = uploadBytesResumable(imageStorageRef, image);
//
//       const videoStorageRef = ref(storage, `courses/videos/${Date.now()}-${video.name}`);
//       const videoUploadTask = uploadBytesResumable(videoStorageRef, video);
//
//       imageUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Image upload: ${progressValue}%`);
//       });
//
//       videoUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
//         const progressValue = 50 + (snapshot.bytesTransferred / snapshot.totalBytes) * 50;
//         setProgress(progressValue);
//         console.log(`Video upload: ${progressValue}%`);
//       });
//
//       const [imageSnapshot, videoSnapshot] = await Promise.all([
//         imageUploadTask,
//         videoUploadTask,
//       ]);
//
//       const imageDownloadURL = await getDownloadURL(imageSnapshot.ref);
//       const videoDownloadURL = await getDownloadURL(videoSnapshot.ref);
//
//       // Create course with pending status
//       const courseData = {
//         instructorId: user.uid,
//         instructorName: user.displayName || user.email || 'Unknown Instructor',
//         title,
//         description,
//         category: selectCategory,
//         level: level as 'Beginner' | 'Intermediate' | 'Advanced',
//         image: imageDownloadURL,
//         videoURL: videoDownloadURL,
//         price: parseFloat(price) || 0,
//         status: 'Pending' as const, // Course starts as pending
//         sections: sections || [],
//         createdAt: serverTimestamp(),
//         lastUpdatedAt: serverTimestamp(),
//         lastUpdatedBy: 'instructor' as const,
//         enrollments: [],
//       };
//
//       await addDoc(collection(db, 'courses'), courseData);
//
//       console.log('Course submitted for approval');
//       setUploading(false);
//       setProgress(100);
//
//       setSubmitMessage({
//         type: 'success',
//         message: 'Course submitted successfully! It will be visible to students once approved by an admin.'
//       });
//
//       // Reset fields
//       setTitle('');
//       setDescription('');
//       setImage(null);
//       setVideo(null);
//       setPrice(0);
//       setSelectedCategory('');
//       setLevel('');
//       setSections([]);
//
//       setTimeout(() => {
//         setSubmitMessage(null);
//         setProgress(0);
//       }, 5000);
//
//     } catch (error) {
//       console.error('Upload error:', error);
//       setUploading(false);
//       setSubmitMessage({
//         type: 'error',
//         message: 'Failed to submit course. Please try again.'
//       });
//       setTimeout(() => setSubmitMessage(null), 5000);
//     }
//   };
//
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
//       {/* Submit Message Notification */}
//       {submitMessage && (
//         <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg border backdrop-blur-sm max-w-md ${
//           submitMessage.type === 'success' 
//             ? 'bg-green-900/80 border-green-600/50 text-green-100' 
//             : 'bg-red-900/80 border-red-600/50 text-red-100'
//         }`}>
//           <div className="flex items-start gap-3">
//             {submitMessage.type === 'success' ? (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
//               </svg>
//             ) : (
//               <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
//                 <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//               </svg>
//             )}
//             <p className="text-sm font-medium">{submitMessage.message}</p>
//           </div>
//         </div>
//       )}
//
//       {/* Animated background elements */}
//       <div className="fixed inset-0 overflow-hidden pointer-events-none">
//         <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
//         <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
//         <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
//       </div>
//
//       <div className="relative z-10 container mx-auto px-4 py-8 lg:px-8">
//         <div className="max-w-5xl mx-auto">
//           {/* Header Section */}
//           <div className="mb-8">
//             <GoBackButton className="mb-6 bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all duration-200 backdrop-blur-sm">
//               ← Back to Courses
//             </GoBackButton>
//             
//             <div className="text-center space-y-4">
//               <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/20 rounded-full text-blue-300 text-sm font-medium backdrop-blur-sm">
//                 <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
//                   <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
//                 </svg>
//                 Course Creator
//               </div>
//               <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
//                 Create New Course
//               </h1>
//               <p className="text-slate-400 text-lg max-w-2xl mx-auto">
//                 Build engaging learning experiences. Your course will be reviewed by our team before going live.
//               </p>
//             </div>
//           </div>
//
//           {/* Main Form */}
//           <form onSubmit={handleUpload} className="space-y-8">
//             {/* Course Details Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5zm3 3a1 1 0 011-1h1a1 1 0 110 2H8a1 1 0 01-1-1zm3 0a1 1 0 011-1h3a1 1 0 110 2h-3a1 1 0 01-1-1z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Information</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Title */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="title" className="text-slate-300 font-medium">Course Title *</Label>
//                   <Input
//                     type="text"
//                     id="title"
//                     placeholder="Enter an engaging course title..."
//                     value={title}
//                     onChange={(e) => setTitle(e.target.value)}
//                     required
//                     className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 text-lg transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Description */}
//                 <div className="lg:col-span-2 space-y-2">
//                   <Label htmlFor="description" className="text-slate-300 font-medium">Course Description *</Label>
//                   <textarea
//                     id="description"
//                     placeholder="Describe what students will learn in this course..."
//                     value={description}
//                     onChange={(e) => setDescription(e.target.value)}
//                     required
//                     className="w-full h-32 p-4 bg-slate-800/50 border border-slate-700/50 text-white placeholder:text-slate-500 rounded-lg resize-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200"
//                   />
//                 </div>
//
//                 {/* Price */}
//                 <div className="space-y-2">
//                   <Label htmlFor="price" className="text-slate-300 font-medium">Course Price *</Label>
//                   <div className="relative">
//                     <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-lg font-medium">$</span>
//                     <Input
//                       type="number"
//                       placeholder="0.00"
//                       value={price}
//                       onChange={(e) => setPrice(e.target.value)}
//                       required
//                       min="0"
//                       step="0.01"
//                       className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 pl-8 text-lg transition-all duration-200"
//                     />
//                   </div>
//                 </div>
//
//                 {/* Category */}
//                 <div className="space-y-2">
//                   <Label htmlFor="category" className="text-slate-300 font-medium">Category *</Label>
//                   <Select
//                     value={selectCategory}
//                     onValueChange={handleSelectChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select a category..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {options.map((option) => (
//                         <SelectItem 
//                           key={option.value} 
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//
//                 {/* Level */}
//                 <div className="space-y-2">
//                   <Label htmlFor="level" className="text-slate-300 font-medium">Difficulty Level *</Label>
//                   <Select
//                     value={level}
//                     onValueChange={handleLevelChange}
//                     required
//                   >
//                     <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-white focus:border-blue-500/50 focus:ring-blue-500/20 h-12 transition-all duration-200">
//                       <SelectValue placeholder="Select difficulty level..." />
//                     </SelectTrigger>
//                     <SelectContent className="bg-slate-800 border-slate-700">
//                       {levelOptions.map((option) => (
//                         <SelectItem 
//                           key={option.value} 
//                           value={option.value}
//                           className="text-white hover:bg-slate-700 focus:bg-slate-700"
//                         >
//                           {option.label}
//                         </SelectItem>
//                       ))}
//                     </SelectContent>
//                   </Select>
//                 </div>
//               </div>
//             </div>
//
//             {/* Media Upload Card */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Media</h2>
//               </div>
//
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 {/* Image Upload */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Thumbnail *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="image/*"
//                       onChange={(e) => handleChange(e, 'image')}
//                       required
//                       className="hidden"
//                       id="image-upload"
//                     />
//                     <label
//                       htmlFor="image-upload"
//                       className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group"
//                     >
//                       <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
//                       </svg>
//                       <p className="text-slate-400 group-hover:text-blue-400 text-sm mt-2 transition-colors">
//                         {image ? image.name : 'Click to upload image'}
//                       </p>
//                     </label>
//                   </div>
//                 </div>
//
//                 {/* Video Upload */}
//                 <div className="space-y-3">
//                   <Label className="text-slate-300 font-medium">Course Preview Video *</Label>
//                   <div className="relative">
//                     <input
//                       type="file"
//                       accept="video/*"
//                       onChange={(e) => handleChange(e, 'video')}
//                       required
//                       className="hidden"
//                       id="video-upload"
//                     />
//                     <label
//                       htmlFor="video-upload"
//                       className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group"
//                     >
//                       <svg className="w-8 h-8 text-slate-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
//                       </svg>
//                       <p className="text-slate-400 group-hover:text-green-400 text-sm mt-2 transition-colors">
//                         {video ? video.name : 'Click to upload video'}
//                       </p>
//                     </label>
//                   </div>
//                 </div>
//               </div>
//             </div>
//
//             {/* Course Sections */}
//             <div className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
//               <div className="flex items-center mb-6">
//                 <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-3">
//                   <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
//                     <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h8a2 2 0 012 2v6a2 2 0 01-2 2H8.5l-1 1H6a2 2 0 01-2-2V5z" clipRule="evenodd" />
//                   </svg>
//                 </div>
//                 <h2 className="text-xl font-semibold text-white">Course Curriculum</h2>
//               </div>
//               <CourseSections sections={sections} setSections={setSections} />
//             </div>
//
//             {/* Submit Button */}
//             <div className="flex justify-center pt-4">
//               <button
//                 type="submit"
//                 disabled={uploading}
//                 className="group relative px-8 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 hover:from-blue-500 hover:via-purple-500 hover:to-blue-500 text-white font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-48"
//               >
//                 {uploading && (
//                   <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 rounded-xl">
//                     <div 
//                       className="h-full bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 rounded-xl transition-all duration-300 flex items-center justify-center"
//                       style={{ width: `${progress}%` }}
//                     />
//                   </div>
//                 )}
//                 <span className="relative flex items-center justify-center">
//                   {uploading ? (
//                     <>
//                       <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
//                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                       </svg>
//                       Uploading {progress.toFixed(0)}%
//                     </>
//                   ) : (
//                     <>
//                       <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
//                       </svg>
//                       Submit for Review
//                     </>
//                   )}
//                 </span>
//               </button>
//             </div>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// };
//
// export default AddCourse;
//
//
