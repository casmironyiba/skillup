'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ChevronLeft, ChevronRight, Play, Pause, Volume2, VolumeX, Maximize, BookOpen, FileText,
  Download, Star, Clock, Users, Trophy, MessageCircle, Share2, Bookmark, ExternalLink,
  CheckCircle, Target, Zap, Award, Loader2, AlertCircle,
} from 'lucide-react'

import ReactPlayer from './ReactPlayer'
import SafeHtml from '@/components/SafeHtml'
import useCourseLearning, { type LearnMaterial } from '@/hooks/courses/useCourseLearning'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Only http(s) links: instructor-supplied URLs must never become javascript: links
const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined)

const PAGE_BG = 'min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50'

function StateCard({
  icon: Icon, gradient, title, titleClass = '', text, children,
}: {
  icon: React.ElementType; gradient: string; title: string; titleClass?: string; text: string; children?: React.ReactNode
}) {
  return (
    <div className={`${PAGE_BG} flex items-center justify-center`}>
      <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80">
        <div className={`w-16 h-16 bg-gradient-to-br ${gradient} rounded-full flex items-center justify-center mx-auto mb-6`}>
          <Icon className="w-8 h-8 text-white" />
        </div>
        <h2 className={`text-2xl font-semibold mb-3 ${titleClass}`}>{title}</h2>
        <p className="text-gray-600 mb-4">{text}</p>
        {children}
      </Card>
    </div>
  )
}

function EmptyState({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="text-center py-12">
      <Icon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
      <p className="text-gray-600">{text}</p>
    </div>
  )
}

function ActivityCard({
  material, icon: Icon, cardClass, iconClass, linkClass, linkLabel,
}: {
  material: LearnMaterial; icon: React.ElementType; cardClass: string; iconClass: string; linkClass: string; linkLabel: string
}) {
  const href = safeUrl(material.url)
  return (
    <Card className={cardClass}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${iconClass}`} />
          {material.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {material.content ? (
          <SafeHtml html={material.content} className="prose prose-sm max-w-none mb-4" />
        ) : href ? (
          <div className="text-center p-4">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center rounded-md px-4 py-2 text-sm font-medium text-white ${linkClass}`}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              {linkLabel}
            </a>
          </div>
        ) : (
          <p className="text-gray-600">Content not available</p>
        )}
      </CardContent>
    </Card>
  )
}

const formatHours = (minutes: number) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`

const Course = ({ courseId: courseIdProp }: { courseId?: string }) => {
  const router = useRouter()
  const params = useParams<{ courseId?: string | string[] }>()
  const routeId = Array.isArray(params?.courseId) ? params.courseId[0] : params?.courseId
  const courseId = courseIdProp ?? routeId

  const {
    course, allSections, currentChapter, currentSection, currentMaterial,
    isLoading, error, unauthorized, isSectionCompleted, updateSectionProgress,
    hasMarkedComplete, setHasMarkedComplete, navigateToNextSection, navigateToPreviousSection,
    navigateToSection, canNavigateNext, canNavigatePrevious, courseProgress,
    completedCount, totalCount, getResumeTime, recordWatchTime,
  } = useCourseLearning(courseId)

  const playerRef = useRef<any>(null)
  const videoBoxRef = useRef<HTMLDivElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [videoProgress, setVideoProgress] = useState(0)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [activeTab, setActiveTab] = useState('Notes')
  const [showControls, setShowControls] = useState(false)
  const [isMuted, setIsMuted] = useState(false)

  // Fresh start whenever the student moves to another section
  useEffect(() => {
    setVideoProgress(0)
    setIsPlaying(false)
  }, [currentSection?.id])

  const markComplete = useCallback(() => {
    if (!currentSection) return
    updateSectionProgress(currentChapter?.id ?? '', currentSection.id, true)
  }, [currentSection, currentChapter, updateSectionProgress])

  const handleProgress = useCallback(
    ({ played }: { played: number }) => {
      setVideoProgress(played * 100)
      // Auto-complete at 80% watched
      if (played >= 0.8 && !hasMarkedComplete && currentSection && !isSectionCompleted()) {
        setHasMarkedComplete(true)
        markComplete()
      }
    },
    [hasMarkedComplete, currentSection, isSectionCompleted, setHasMarkedComplete, markComplete]
  )

  const handleEnded = useCallback(() => {
    setIsPlaying(false)
    if (currentSection && !currentSection.isCompleted) markComplete()
  }, [currentSection, markComplete])

  const toggleFullscreen = useCallback(() => {
    const el = videoBoxRef.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else el.requestFullscreen?.()
  }, [])

  if (isLoading) {
    return (
      <div className={`${PAGE_BG} flex items-center justify-center`}>
        <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80">
          <Loader2 className="w-16 h-16 text-blue-600 mx-auto mb-6 animate-spin" />
          <h2 className="text-2xl font-semibold mb-3">Loading Course...</h2>
          <p className="text-gray-600">Please wait while we load your content.</p>
        </Card>
      </div>
    )
  }

  if (unauthorized) {
    return (
      <StateCard icon={BookOpen} gradient="from-blue-500 to-purple-600" title="Authentication Required" text="Please sign in to view this course.">
        <Button onClick={() => router.push('/login')}>Sign In</Button>
      </StateCard>
    )
  }

  if (error) {
    return (
      <StateCard icon={AlertCircle} gradient="from-red-500 to-pink-600" title="Error Loading Course" titleClass="text-red-600" text={error}>
        <Button onClick={() => window.location.reload()}>Try Again</Button>
      </StateCard>
    )
  }

  if (!course || !currentSection) {
    return (
      <StateCard icon={BookOpen} gradient="from-orange-500 to-red-600" title="Course Not Found" titleClass="text-orange-600" text="The requested course or section could not be found.">
        <Button variant="outline" onClick={() => window.history.back()}>Go Back</Button>
      </StateCard>
    )
  }

  const materials = currentSection.learningMaterials
  const byType = (type: string) => materials.filter(m => m.type === type)
  const notes = byType('document')
  const resources = materials.filter(m => safeUrl(m.url) && (m.type === 'document' || m.fileName))
  const quizzes = byType('quiz')
  const assignments = byType('assignment')
  const videoUrl = safeUrl(currentMaterial?.url)

  return (
    <div className={PAGE_BG}>
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
            <span>{course.title}</span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span>{currentChapter?.title}</span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="text-blue-600 font-medium">{currentSection.title}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{currentMaterial?.title || currentSection.title}</h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                      {course.instructorName?.[0] || 'I'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium text-gray-900">{course.instructorName || 'Instructor'}</span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  {course.rating !== null && (
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span>{course.rating}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>{course.students.toLocaleString()} students</span>
                  </div>
                  {course.duration > 0 && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{formatHours(course.duration)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBookmarked(b => !b)}
                className={isBookmarked ? 'bg-blue-50 border-blue-200 text-blue-600' : 'hover:bg-gray-50'}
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
          {/* Main content */}
          <div className="xl:col-span-2 space-y-6">
            <Card className="overflow-hidden border-0 shadow-xl bg-gradient-to-br from-white to-gray-50/50">
              <CardContent className="p-0">
                <div
                  ref={videoBoxRef}
                  className="relative aspect-video bg-gradient-to-br from-gray-900 to-gray-800 overflow-hidden group"
                  onMouseEnter={() => setShowControls(true)}
                  onMouseLeave={() => setShowControls(false)}
                >
                  {videoUrl ? (
                    <>
                      <ReactPlayer
                        key={currentSection.id}
                        ref={playerRef}
                        url={videoUrl}
                        courseId={course.id}
                        sectionId={currentSection.id}
                        initialTime={getResumeTime(currentSection.id)}
                        onTimeSaved={recordWatchTime}
                        controls={false}
                        width="100%"
                        height="100%"
                        playing={isPlaying}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                        onProgress={handleProgress}
                        onEnded={handleEnded}
                        muted={isMuted}
                        config={{ file: { attributes: { controlsList: 'nodownload' } } }}
                      />

                      <div
                        className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent transition-opacity duration-300 ${
                          showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        {!isPlaying && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Button
                              variant="ghost"
                              size="lg"
                              className="w-20 h-20 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white rounded-full"
                              onClick={() => setIsPlaying(true)}
                            >
                              <Play className="w-8 h-8 ml-1" fill="currentColor" />
                            </Button>
                          </div>
                        )}

                        <div className="absolute bottom-0 left-0 right-0 p-6">
                          <div className="flex items-center gap-4 mb-4">
                            <Button variant="ghost" size="sm" className="text-white hover:bg-white/20" onClick={() => setIsPlaying(p => !p)}>
                              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                            </Button>
                            <div className="flex-1">
                              <Progress value={videoProgress} className="h-1 bg-white/20" />
                            </div>
                            <span className="text-white text-sm">{Math.round(videoProgress)}%</span>
                            <div className="flex items-center gap-2">
                              <Button variant="ghost" size="sm" className="text-white hover:bg-white/20" onClick={() => setIsMuted(m => !m)}>
                                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                              </Button>
                              <Button variant="ghost" size="sm" className="text-white hover:bg-white/20" onClick={toggleFullscreen}>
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

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={navigateToPreviousSection} disabled={!canNavigatePrevious} className="flex items-center gap-2">
                <ChevronLeft className="w-4 h-4" />
                Previous Section
              </Button>

              {isSectionCompleted() ? (
                <Badge className="bg-green-100 text-green-800 px-4 py-2">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Completed
                </Badge>
              ) : (
                <Button onClick={markComplete} className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Mark Complete
                </Button>
              )}

              <Button variant="outline" onClick={navigateToNextSection} disabled={!canNavigateNext} className="flex items-center gap-2">
                Next Section
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            {/* Tabs */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <CardHeader className="pb-4">
                  <TabsList className="grid w-full grid-cols-4 bg-gray-100/80">
                    <TabsTrigger value="Notes" className="flex items-center gap-2"><FileText className="w-4 h-4" />Notes</TabsTrigger>
                    <TabsTrigger value="Resources" className="flex items-center gap-2"><Download className="w-4 h-4" />Resources</TabsTrigger>
                    <TabsTrigger value="Quiz" className="flex items-center gap-2"><Target className="w-4 h-4" />Quiz</TabsTrigger>
                    <TabsTrigger value="Assignment" className="flex items-center gap-2"><Zap className="w-4 h-4" />Assignment</TabsTrigger>
                  </TabsList>
                </CardHeader>

                <CardContent className="pt-0">
                  <TabsContent value="Notes" className="mt-0">
                    <div className="space-y-6">
                      {notes.length === 0 ? (
                        <EmptyState icon={FileText} text="No notes available for this section." />
                      ) : (
                        notes.map(m => (
                          <Card key={m.id} className="bg-gray-50/50 border-0">
                            <CardHeader className="pb-3">
                              <CardTitle className="text-lg font-semibold">{m.title}</CardTitle>
                            </CardHeader>
                            <CardContent>
                              {m.content ? (
                                <SafeHtml html={m.content} className="prose prose-sm max-w-none" />
                              ) : (
                                <p className="text-gray-600">Content not available</p>
                              )}
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="Resources" className="mt-0">
                    <div className="space-y-4">
                      {resources.length === 0 ? (
                        <EmptyState icon={Download} text="No downloadable resources available for this section." />
                      ) : (
                        resources.map(r => (
                          <Card key={r.id} className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200/50 hover:shadow-md transition-shadow">
                            <CardContent className="p-6">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                    <FileText className="w-6 h-6 text-white" />
                                  </div>
                                  <div>
                                    <h5 className="font-semibold text-gray-900">{r.title}</h5>
                                    {r.fileName && <p className="text-sm text-gray-600">{r.fileName}</p>}
                                    {r.fileSize > 0 && (
                                      <p className="text-xs text-gray-500">Size: {(r.fileSize / 1024 / 1024).toFixed(2)} MB</p>
                                    )}
                                  </div>
                                </div>
                                <a
                                  href={safeUrl(r.url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center rounded-md px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                                >
                                  <Download className="w-4 h-4 mr-2" />
                                  Download
                                </a>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="Quiz" className="mt-0">
                    <div className="space-y-6">
                      {quizzes.length === 0 ? (
                        <EmptyState icon={Target} text="No quiz available for this section." />
                      ) : (
                        quizzes.map(q => (
                          <ActivityCard
                            key={q.id}
                            material={q}
                            icon={Target}
                            iconClass="text-green-600"
                            cardClass="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200/50"
                            linkClass="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                            linkLabel="Take Quiz"
                          />
                        ))
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="Assignment" className="mt-0">
                    <div className="space-y-6">
                      {assignments.length === 0 ? (
                        <EmptyState icon={Zap} text="No assignment available for this section." />
                      ) : (
                        assignments.map(a => (
                          <ActivityCard
                            key={a.id}
                            material={a}
                            icon={Zap}
                            iconClass="text-purple-600"
                            cardClass="bg-gradient-to-r from-purple-50 to-violet-50 border-purple-200/50"
                            linkClass="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700"
                            linkLabel="View Assignment"
                          />
                        ))
                      )}
                    </div>
                  </TabsContent>
                </CardContent>
              </Tabs>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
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
                    <div className="text-2xl font-bold text-blue-600">{completedCount}</div>
                    <div className="text-xs text-gray-600">Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">{totalCount - completedCount}</div>
                    <div className="text-xs text-gray-600">Remaining</div>
                  </div>
                </div>
                <Button
                  disabled={courseProgress < 100}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  <Award className="w-4 h-4 mr-2" />
                  View Certificate
                </Button>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Course Sections</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-80 overflow-y-auto">
                {allSections.map((section, index) => (
                  <div
                    key={section.id}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      currentSection.id === section.id ? 'bg-blue-100 border-2 border-blue-300' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                    onClick={() => navigateToSection(section.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{section.title}</h4>
                        {section.duration > 0 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {Math.floor(section.duration / 60)}:{(section.duration % 60).toString().padStart(2, '0')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        {section.isCompleted && <CheckCircle className="w-4 h-4 text-green-500 fill-current" />}
                        <span className="text-xs text-gray-400">#{index + 1}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-white to-gray-50/50">
              <CardContent className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="w-16 h-16">
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xl">
                      {course.instructorName?.[0] || 'I'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900 mb-1">{course.instructorName || 'Instructor'}</h4>
                    <p className="text-sm text-gray-600">Course Instructor</p>
                  </div>
                </div>
                {course.description && <p className="text-sm text-gray-600">{course.description}</p>}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-white to-indigo-50/50">
              <CardHeader>
                <CardTitle className="text-lg">Course Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Students enrolled</span>
                  <span className="font-semibold">{course.students.toLocaleString()}</span>
                </div>
                {course.rating !== null && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Average rating</span>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold">{course.rating}</span>
                    </div>
                  </div>
                )}
                {course.level && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Course level</span>
                    <span className="font-semibold">{course.level}</span>
                  </div>
                )}
                {course.duration > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total duration</span>
                    <span className="font-semibold">{formatHours(course.duration)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Course
