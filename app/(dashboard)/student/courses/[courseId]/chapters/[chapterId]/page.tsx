'use client'
import React, { useRef, useState,  useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  BookOpen,
  FileText,
  Download,
  Star,
  Clock,
  Users,
  Trophy,
  MessageCircle,
  Share2,
  Bookmark,
  ExternalLink,
  CheckCircle,
  Target,
  Zap,
  Award,
  Eye,
  Loader2,
  AlertCircle,
} from "lucide-react";

import ReactPlayer from './ReactPlayer';
import useCourseProgressData from './useCourseProgressData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const Course = () => {
  const {
    user,
    courses,
    allSections,
    userProgress,
    currentChapter,
    currentSection,
    currentSectionIndex,
    currentMaterial,
    isLoading,
    isSectionCompleted,
    updateSectionProgress,
    hasMarkedComplete,
    setHasMarkedComplete,
    navigateToNextSection,
    navigateToPreviousSection,
    navigateToSection, // Added this function
    canNavigateNext,
    canNavigatePrevious,
    courseProgress,
    error
  } = useCourseProgressData();
  console.log(courses)

  const playerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [activeTab, setActiveTab] = useState("Notes");
  const [showControls, setShowControls] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Get the first course for display (assuming user is viewing one course at a time)
  const currentCourse = courses?.[0];

  console.log('Current Section:', currentSection);
  console.log('All Sections:', allSections);
  console.log('Current Course:', currentCourse);

  const handleProgress = useCallback(({ played }: any) => {
    setVideoProgress(played * 100);
    // Auto-complete at 80% progress
    if (
      played >= 0.8 &&
      !hasMarkedComplete &&
      currentMaterial &&
      currentSection &&
      currentChapter &&
      !isSectionCompleted()
    ) {
      setHasMarkedComplete(true);
      updateSectionProgress(currentChapter.id, currentSection.id, true);
    }
  }, [hasMarkedComplete, currentMaterial, currentSection, currentChapter, isSectionCompleted, updateSectionProgress, setHasMarkedComplete]);

  const handlePlayPause = useCallback(() => {
    setIsPlaying(!isPlaying);
  }, [isPlaying]);

  const handleBookmark = useCallback(() => {
    setIsBookmarked(!isBookmarked);
  }, [isBookmarked]);

  const toggleMute = useCallback(() => {
    setIsMuted(!isMuted);
  }, [isMuted]);

  // Get learning materials by type
  const getMaterialsByType = useCallback((type: string) => {
    return currentSection?.learningMaterials?.filter(
      (m) => m.type.toLowerCase() === type.toLowerCase()
    ) || [];
  }, [currentSection?.learningMaterials]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50 flex items-center justify-center">
        <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80">
          <Loader2 className="w-16 h-16 text-blue-600 mx-auto mb-6 animate-spin" />
          <h2 className="text-2xl font-semibold mb-3">Loading Course...</h2>
          <p className="text-gray-600">Please wait while we load your content.</p>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50 flex items-center justify-center">
        <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80">
          <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-semibold mb-3 text-red-600">Error Loading Course</h2>
          <p className="text-gray-600 mb-4">We encountered an error while loading the course content.</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </Card>
      </div>
    );
  }

  // Authentication check
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50 flex items-center justify-center">
        <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-semibold mb-3">Authentication Required</h2>
          <p className="text-gray-600 mb-4">Please sign in to view this course.</p>
          <Button>Sign In</Button>
        </Card>
      </div>
    );
  }

  // Course not found
  if (!currentCourse || !currentSection) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50 flex items-center justify-center">
        <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-semibold mb-3 text-orange-600">Course Not Found</h2>
          <p className="text-gray-600 mb-4">The requested course or section could not be found.</p>
          <Button variant="outline" onClick={() => window.history.back()}>
            Go Back
          </Button>
        </Card>
      </div>
    );
  }

  // Get video learning material from current section
  const videoMaterial = currentSection?.learningMaterials?.find((m) => m.type === "video");

  console.log(videoMaterial?.url)
  // Calculate completed sections count across all courses
  const completedSectionsCount = courses?.reduce((total, course) => {
    return total + (course.chapters?.reduce((chapterTotal, chapter) => {
      return chapterTotal + (chapter.sections?.filter(s => s.isCompleted)?.length || 0);
    }, 0) || 0);
  }, 0) || 0;

  // Calculate total sections count across all courses
  const totalSectionsCount = courses?.reduce((total, course) => {
    return total + (course.chapters?.reduce((chapterTotal, chapter) => {
      return chapterTotal + (chapter.sections?.length || 0);
    }, 0) || 0);
  }, 0) || 0;

  // Calculate remaining sections
  const remainingSectionsCount = totalSectionsCount - completedSectionsCount;

  // Find current chapter based on current section
  const getCurrentChapter = () => {
    if (!currentSection || !currentCourse) return null;
    return currentCourse.chapters?.find(chapter =>
      chapter.sections?.some(section => section.id === currentSection.id)
    );
  };

  const actualCurrentChapter = getCurrentChapter();
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
      {/* Enhanced Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
            <span className="hover:text-blue-600 cursor-pointer transition-colors">
              {currentCourse?.title}
            </span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="hover:text-blue-600 cursor-pointer transition-colors">
              {actualCurrentChapter?.title}
            </span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="text-blue-600 font-medium">
              {currentSection?.title}
            </span>
          </div>

          {/* Title and Actions */}
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {currentMaterial?.title || currentSection?.title}
              </h1>
              {/* Instructor Info */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                      {currentCourse?.instructorName?.[0] || 'I'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium text-gray-900">{currentCourse?.instructorName || 'Instructor'}</span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span>{currentCourse?.rating || '4.5'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>{currentCourse?.students?.toLocaleString() || '0'} students</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>
                      {Math.floor((currentCourse?.duration || 0) / 60)}h {(currentCourse?.duration || 0) % 60}m
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBookmark}
                className={`${isBookmarked
                  ? 'bg-blue-50 border-blue-200 text-blue-600'
                  : 'hover:bg-gray-50'
                  }`}
              >
                <Bookmark className={`w-4 h-4 mr-2 ${isBookmarked ? 'fill-blue-600' : ''}`} />
                {isBookmarked ? 'Bookmarked' : 'Bookmark'}
              </Button>
              <Button variant="outline" size="sm">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button variant="outline" size="sm">
                <MessageCircle className="w-4 h-4 mr-2" />
                Discuss
              </Button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
              <span>Section Progress</span>
              <span>{Math.round(videoProgress)}% Complete</span>
            </div>
            <Progress value={videoProgress} className="h-2" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="xl:col-span-2 space-y-6">
            {/* Enhanced Video Player with Firebase */}
            <Card className="overflow-hidden border-0 shadow-xl bg-gradient-to-br from-white to-gray-50/50">
              <CardContent className="p-0">
                <div
                  className="relative aspect-video bg-gradient-to-br from-gray-900 to-gray-800 overflow-hidden group"
                  onMouseEnter={() => setShowControls(true)}
                  onMouseLeave={() => setShowControls(false)}
                >
                  {videoMaterial?.url ? (
                    <>
                      <ReactPlayer
                        ref={playerRef}
                        url={videoMaterial.url}
                        courseId={currentCourse?.id}
                        sectionId={currentSection.id}
                        userId={user.uid}
                        controls={false}
                        width="100%"
                        height="100%"
                        playing={isPlaying}
                        onProgress={handleProgress}
                        volume={isMuted ? 0 : volume}
                        config={{
                          file: {
                            attributes: {
                              controlsList: "nodownload",
                            },
                          },
                        }}
                      />

                      {/* Custom Video Controls Overlay */}
                      <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent transition-opacity duration-300 ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}`}>
                        {/* Center Play Button */}
                        {!isPlaying && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Button
                              variant="ghost"
                              size="lg"
                              className="w-20 h-20 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white rounded-full"
                              onClick={handlePlayPause}
                            >
                              <Play className="w-8 h-8 ml-1" fill="currentColor" />
                            </Button>
                          </div>
                        )}

                        {/* Bottom Controls */}
                        <div className="absolute bottom-0 left-0 right-0 p-6">
                          <div className="flex items-center gap-4 mb-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-white hover:bg-white/20"
                              onClick={handlePlayPause}
                            >
                              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                            </Button>
                            <div className="flex-1">
                              <Progress value={videoProgress} className="h-1 bg-white/20" />
                            </div>
                            <div className="flex items-center gap-2 text-white text-sm">
                              <span>{Math.round(videoProgress)}%</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-white hover:bg-white/20"
                                onClick={toggleMute}
                              >
                                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                              </Button>
                              <Button variant="ghost" size="sm" className="text-white hover:bg-white/20">
                                <Maximize className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center text-gray-400">
                        <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <p className="text-lg font-medium">No video available</p>
                        <p className="text-sm">Check other learning materials below</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={navigateToPreviousSection}
                disabled={!canNavigatePrevious}
                className="flex items-center gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Section
              </Button>

              <div className="flex items-center gap-3">
                {isSectionCompleted() ? (
                  <Badge className="bg-green-100 text-green-800 px-4 py-2">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Completed
                  </Badge>
                ) : (
                  <Button
                    onClick={() => updateSectionProgress(
                      actualCurrentChapter?.id || '',
                      currentSection?.id || '',
                      true
                    )}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark Complete
                  </Button>
                )}
              </div>

              <Button
                variant="outline"
                onClick={navigateToNextSection}
                disabled={!canNavigateNext}
                className="flex items-center gap-2"
              >
                Next Section
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            {/* Content Tabs - keeping your existing tab content */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <CardHeader className="pb-4">
                  <TabsList className="grid w-full grid-cols-4 bg-gray-100/80">
                    <TabsTrigger value="Notes" className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Notes
                    </TabsTrigger>
                    <TabsTrigger value="Resources" className="flex items-center gap-2">
                      <Download className="w-4 h-4" />
                      Resources
                    </TabsTrigger>
                    <TabsTrigger value="Quiz" className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Quiz
                    </TabsTrigger>
                    <TabsTrigger value="Assignment" className="flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      Assignment
                    </TabsTrigger>
                  </TabsList>
                </CardHeader>

                <CardContent className="pt-0">
                  <TabsContent value="Notes" className="mt-0">
                    <div className="space-y-6">
                      {(() => {
                        const documentMaterials = getMaterialsByType("document");
                        if (documentMaterials.length === 0) {
                          return (
                            <div className="text-center py-12">
                              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                              <p className="text-gray-600">No notes available for this section.</p>
                            </div>
                          );
                        }
                        return documentMaterials.map((material) => (
                          <Card key={material.id} className="bg-gray-50/50 border-0">
                            <CardHeader className="pb-3">
                              <CardTitle className="text-lg font-semibold">{material.title}</CardTitle>
                            </CardHeader>
                            <CardContent>
                              {material.content ? (
                                <div
                                  className="prose prose-sm max-w-none"
                                  dangerouslySetInnerHTML={{ __html: material.content }}
                                />
                              ) : (
                                <p className="text-gray-600">Content not available</p>
                              )}
                            </CardContent>
                          </Card>
                        ));
                      })()}
                    </div>
                  </TabsContent>

                  <TabsContent value="Resources" className="mt-0">
                    <div className="space-y-4">
                      {(() => {
                        const resourceMaterials = currentSection?.learningMaterials?.filter(
                          (m) =>
                            (m.type === "document" && m.url) ||
                            (m.fileName && m.storagePath)
                        ) || [];
                        if (resourceMaterials.length === 0) {
                          return (
                            <div className="text-center py-12">
                              <Download className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                              <p className="text-gray-600">No downloadable resources available for this section.</p>
                            </div>
                          );
                        }
                        return resourceMaterials.map((resource) => (
                          <Card key={resource.id} className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200/50 hover:shadow-md transition-shadow">
                            <CardContent className="p-6">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                    <FileText className="w-6 h-6 text-white" />
                                  </div>
                                  <div>
                                    <h5 className="font-semibold text-gray-900">{resource.title}</h5>
                                    {resource.fileName && (
                                      <p className="text-sm text-gray-600">📄 {resource.fileName}</p>
                                    )}
                                    {resource.fileSize && (
                                      <p className="text-xs text-gray-500">
                                        Size: {(resource.fileSize / 1024 / 1024).toFixed(2)} MB
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {(resource.url || resource.storagePath) && (
                                  <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700">
                                    <a
                                      href={resource.url || resource.storagePath}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center"
                                    >
                                      <Download className="w-4 h-4 mr-2" />
                                      Download
                                    </a>
                                  </Button>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ));
                      })()}
                    </div>
                  </TabsContent>

                  <TabsContent value="Quiz" className="mt-0">
                    <div className="space-y-6">
                      {(() => {
                        const quizMaterials = getMaterialsByType("quiz");
                        if (quizMaterials.length === 0) {
                          return (
                            <div className="text-center py-12">
                              <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                              <p className="text-gray-600">No quiz available for this section.</p>
                            </div>
                          );
                        }
                        return quizMaterials.map((quiz) => (
                          <Card key={quiz.id} className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200/50">
                            <CardHeader>
                              <CardTitle className="flex items-center gap-2">
                                <Target className="w-5 h-5 text-green-600" />
                                {quiz.title}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              {quiz.content ? (
                                <div
                                  className="prose prose-sm max-w-none mb-4"
                                  dangerouslySetInnerHTML={{ __html: quiz.content }}
                                />
                              ) : quiz.url ? (
                                <div className="text-center p-4">
                                  <Button className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700">
                                    <a
                                      href={quiz.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center"
                                    >
                                      <ExternalLink className="w-4 h-4 mr-2" />
                                      Take Quiz
                                    </a>
                                  </Button>
                                </div>
                              ) : (
                                <p className="text-gray-600">Quiz content not available</p>
                              )}
                            </CardContent>
                          </Card>
                        ));
                      })()}
                    </div>
                  </TabsContent>

                  <TabsContent value="Assignment" className="mt-0">
                    <div className="space-y-6">
                      {(() => {
                        const assignmentMaterials = getMaterialsByType("assignment");
                        if (assignmentMaterials.length === 0) {
                          return (
                            <div className="text-center py-12">
                              <Zap className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                              <p className="text-gray-600">No assignment available for this section.</p>
                            </div>
                          );
                        }
                        return assignmentMaterials.map((assignment) => (
                          <Card key={assignment.id} className="bg-gradient-to-r from-purple-50 to-violet-50 border-purple-200/50">
                            <CardHeader>
                              <CardTitle className="flex items-center gap-2">
                                <Zap className="w-5 h-5 text-purple-600" />
                                {assignment.title}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              {assignment.content ? (
                                <div
                                  className="prose prose-sm max-w-none mb-4"
                                  dangerouslySetInnerHTML={{ __html: assignment.content }}
                                />
                              ) : assignment.url ? (
                                <div className="text-center p-4">
                                  <Button className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700">
                                    <a
                                      href={assignment.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center"
                                    >
                                      <ExternalLink className="w-4 h-4 mr-2" />
                                      View Assignment
                                    </a>
                                  </Button>
                                </div>
                              ) : (
                                <p className="text-gray-600">Assignment content not available</p>
                              )}
                            </CardContent>
                          </Card>
                        ));
                      })()}
                    </div>
                  </TabsContent>
                </CardContent>
              </Tabs>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Course Progress Card */}
            <Card className="border-0 shadow-xl bg-gradient-to-br from-white to-blue-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  Your Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Course Completion</span>
                    <span className="font-semibold">{courseProgress}%</span>
                  </div>
                  <Progress value={courseProgress} className="h-2" />
                </div>
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {completedSectionsCount}
                    </div>
                    <div className="text-xs text-gray-600">Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {remainingSectionsCount}
                    </div>
                    <div className="text-xs text-gray-600">Remaining</div>
                  </div>
                </div>
                <Button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  <Award className="w-4 h-4 mr-2" />
                  View Certificate
                </Button>
              </CardContent>
            </Card>

            {/* Course Sections Sidebar with Working Navigation */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Course Sections</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-80 overflow-y-auto">
                {allSections?.map((section, index) => (
                  <div
                    key={section.id}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${currentSection?.id === section.id
                        ? 'bg-blue-100 border-2 border-blue-300'
                        : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    onClick={() => navigateToSection(section.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{section.title}</h4>
                        <p className="text-xs text-gray-500 mt-1">
                          {Math.floor((section.duration || 0) / 60)}:{((section.duration || 0) % 60).toString().padStart(2, '0')}
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        {section.isCompleted && (
                          <CheckCircle className="w-4 h-4 text-green-500 fill-current" />
                        )}
                        <span className="text-xs text-gray-400">#{index + 1}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Instructor Card */}
            <Card className="border-0 shadow-xl bg-gradient-to-br from-white to-gray-50/50">
              <CardContent className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="w-16 h-16">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xl">
                      {currentCourse?.instructorName?.[0] || 'I'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900 mb-1">
                      {currentCourse?.instructorName || 'Instructor'}
                    </h4>
                    <p className="text-sm text-gray-600 mb-2">Course Instructor</p>
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        <span>{currentCourse?.rating || '4.5'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        <span>{currentCourse?.students?.toLocaleString() || '0'} students</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        <span>12 courses</span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  {currentCourse?.description || 'Expert instructor with years of experience in the field.'}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Message
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    <Eye className="w-4 h-4 mr-2" />
                    Profile
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Course Stats */}
            <Card className="border-0 shadow-xl bg-gradient-to-br from-white to-indigo-50/50">
              <CardHeader>
                <CardTitle className="text-lg">Course Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Students enrolled</span>
                  <span className="font-semibold">{currentCourse?.students?.toLocaleString() || '0'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Average rating</span>
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">{currentCourse?.rating || '4.5'}</span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Course level</span>
                  <span className="font-semibold">{currentCourse?.level || 'Intermediate'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total duration</span>
                  <span className="font-semibold">
                    {Math.floor((currentCourse?.duration || 0) / 60)}h {(currentCourse?.duration || 0) % 60}m
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Course;

