'use client';

import { ChangeEvent, FC, useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  UploadTaskSnapshot,
} from 'firebase/storage';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '@/lib/firebaseConfig';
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
import CourseSections from '@/components/CourseSections';

interface Course {
  id: string;
  instructorId: string;
  instructorName: string;
  title: string;
  description: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  image: string;
  videoURL: string;
  price: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  sections: any[];
  createdAt: any;
  lastUpdatedAt: any;
  lastUpdatedBy: 'instructor' | 'admin';
  enrollments: any[];
}

const EditCourse: FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const courseId = params?.id as string;
  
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

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [price, setPrice] = useState<any>(0);
  const [selectCategory, setSelectedCategory] = useState('');
  const [level, setLevel] = useState('');
  const [sections, setSections] = useState<any[]>([]);
  
  // UI states
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [submitMessage, setSubmitMessage] = useState<{type: 'success' | 'error', message: string} | null>(null);
  
  // Course data
  const [course, setCourse] = useState<Course | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState('');
  const [currentVideoUrl, setCurrentVideoUrl] = useState('');

  // Load course data
  useEffect(() => {
    const loadCourse = async () => {
      if (!courseId || !user) return;

      try {
        const courseDoc = await getDoc(doc(db, 'courses', courseId));
        
        if (!courseDoc.exists()) {
          setSubmitMessage({
            type: 'error',
            message: 'Course not found'
          });
          return;
        }

        const courseData = { id: courseDoc.id, ...courseDoc.data() } as Course;
        
        // Check if user is authorized to edit
        if (courseData.instructorId !== user.uid) {
          setSubmitMessage({
            type: 'error',
            message: 'You are not authorized to edit this course'
          });
          return;
        }

        setCourse(courseData);
        
        // Populate form fields
        setTitle(courseData.title);
        setDescription(courseData.description);
        setPrice(courseData.price);
        setSelectedCategory(courseData.category);
        setLevel(courseData.level);
        setSections(courseData.sections || []);
        setCurrentImageUrl(courseData.image);
        setCurrentVideoUrl(courseData.videoURL);
        
        setLoading(false);
      } catch (error) {
        console.error('Error loading course:', error);
        setSubmitMessage({
          type: 'error',
          message: 'Failed to load course data'
        });
        setLoading(false);
      }
    };

    loadCourse();
  }, [courseId, user]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement>,
    type: 'image' | 'video',
  ) => {
    if (e.target.files && e.target.files[0]) {
      type === 'image' ? setImage(e.target.files[0]) : setVideo(e.target.files[0]);
    }
  };

  const handleSelectChange = (value: string) => {
    setSelectedCategory(value);
  };

  const handleLevelChange = (value: string) => {
    setLevel(value);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !description || !selectCategory || !level) {
      setSubmitMessage({
        type: 'error',
        message: 'Please provide all required fields'
      });
      setTimeout(() => setSubmitMessage(null), 5000);
      return;
    }

    if (!user || !course) {
      setSubmitMessage({
        type: 'error',
        message: 'Authentication error'
      });
      setTimeout(() => setSubmitMessage(null), 5000);
      return;
    }

    setUploading(true);

    try {
      let imageDownloadURL = currentImageUrl;
      let videoDownloadURL = currentVideoUrl;

      // Upload new image if provided
      if (image) {
        const imageStorageRef = ref(storage, `courses/images/${Date.now()}-${image.name}`);
        const imageUploadTask = uploadBytesResumable(imageStorageRef, image);

        imageUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
          const progressValue = (snapshot.bytesTransferred / snapshot.totalBytes) * (video ? 50 : 100);
          setProgress(progressValue);
        });

        const imageSnapshot = await imageUploadTask;
        imageDownloadURL = await getDownloadURL(imageSnapshot.ref);
      }

      // Upload new video if provided
      if (video) {
        const videoStorageRef = ref(storage, `courses/videos/${Date.now()}-${video.name}`);
        const videoUploadTask = uploadBytesResumable(videoStorageRef, video);

        videoUploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
          const progressValue = (image ? 50 : 0) + (snapshot.bytesTransferred / snapshot.totalBytes) * (image ? 50 : 100);
          setProgress(progressValue);
        });

        const videoSnapshot = await videoUploadTask;
        videoDownloadURL = await getDownloadURL(videoSnapshot.ref);
      }

      // Update course data
      const updatedCourseData = {
        title,
        description,
        category: selectCategory,
        level: level as 'Beginner' | 'Intermediate' | 'Advanced',
        image: imageDownloadURL,
        videoURL: videoDownloadURL,
        price: parseFloat(price) || 0,
        sections: sections || [],
        lastUpdatedAt: serverTimestamp(),
        lastUpdatedBy: 'instructor' as const,
        // Reset status to pending if course was previously rejected and now being updated
        ...(course.status === 'Rejected' && { status: 'Pending' as const })
      };

      await updateDoc(doc(db, 'courses', courseId), updatedCourseData);

      setUploading(false);
      setProgress(100);

      const statusMessage = course.status === 'Rejected' 
        ? 'Course updated and resubmitted for review!'
        : 'Course updated successfully!';

      setSubmitMessage({
        type: 'success',
        message: statusMessage
      });

      // Reset file inputs
      setImage(null);
      setVideo(null);

      setTimeout(() => {
        setSubmitMessage(null);
        setProgress(0);
        // Redirect back to instructor dashboard
        router.push('/instructor/courses');
      }, 3000);

    } catch (error) {
      console.error('Update error:', error);
      setUploading(false);
      setSubmitMessage({
        type: 'error',
        message: 'Failed to update course. Please try again.'
      });
      setTimeout(() => setSubmitMessage(null), 5000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading course data...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-400 mb-2">Course Not Found</h2>
          <p className="text-slate-400 mb-4">The course you're looking for doesn't exist or you don't have permission to edit it.</p>
          <GoBackButton className="bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-700/50">
            ← Back to Courses
          </GoBackButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Submit Message Notification */}
      {submitMessage && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg border backdrop-blur-sm max-w-md ${
          submitMessage.type === 'success' 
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
              <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/20 rounded-full text-orange-300 text-sm font-medium backdrop-blur-sm">
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
                Edit Course
              </div>
              <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Update Your Course
              </h1>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                Make changes to your course content. Your updates will be reviewed if the course status changes.
              </p>
              
              {/* Course Status Badge */}
              <div className="flex justify-center">
                <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                  course.status === 'Approved' 
                    ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                    : course.status === 'Pending'
                    ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                    : 'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}>
                  <div className={`w-2 h-2 rounded-full mr-2 ${
                    course.status === 'Approved' 
                      ? 'bg-green-400'
                      : course.status === 'Pending'
                      ? 'bg-yellow-400'
                      : 'bg-red-400'
                  }`}></div>
                  Status: {course.status}
                </div>
              </div>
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

                {/* Price */}
                <div className="space-y-2">
                  <Label htmlFor="price" className="text-slate-300 font-medium">Course Price *</Label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 text-lg font-medium">$</span>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      required
                      min="0"
                      step="0.01"
                      className="bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20 h-12 pl-8 text-lg transition-all duration-200"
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
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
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
                {/* Image Upload */}
                <div className="space-y-3">
                  <Label className="text-slate-300 font-medium">Course Thumbnail</Label>
                  {currentImageUrl && (
                    <div className="mb-3">
                      <p className="text-sm text-slate-400 mb-2">Current thumbnail:</p>
                      <img src={currentImageUrl} alt="Current thumbnail" className="w-full h-32 object-cover rounded-lg border border-slate-600" />
                    </div>
                  )}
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
                      className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group"
                    >
                      <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-slate-400 group-hover:text-blue-400 text-sm mt-2 transition-colors">
                        {image ? image.name : 'Click to upload new image'}
                      </p>
                    </label>
                  </div>
                </div>

                {/* Video Upload */}
                <div className="space-y-3">
                  <Label className="text-slate-300 font-medium">Course Preview Video</Label>
                  {currentVideoUrl && (
                    <div className="mb-3">
                      <p className="text-sm text-slate-400 mb-2">Current video:</p>
                      <video src={currentVideoUrl} className="w-full h-32 object-cover rounded-lg border border-slate-600" controls />
                    </div>
                  )}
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
                      className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-600 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-200 group"
                    >
                      <svg className="w-8 h-8 text-slate-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <p className="text-slate-400 group-hover:text-green-400 text-sm mt-2 transition-colors">
                        {video ? video.name : 'Click to upload new video'}
                      </p>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Course Sections */}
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
              <CourseSections sections={sections} setSections={setSections} />
            </div>

            {/* Submit Button */}
            <div className="flex justify-center pt-4">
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
