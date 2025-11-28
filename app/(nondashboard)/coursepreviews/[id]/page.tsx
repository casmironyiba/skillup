"use client";

import React from 'react'
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { Play, Clock, BookOpen, Users, Video } from "lucide-react";
import { getCourseByIdQuery } from '@/actions/courses/getCoursesQuery';
import { ICourse } from '@/types/user';

const CoursePreviews = () => {
  const params = useParams();
  const courseId = params?.id as string;
  const [course, setCourse] = useState<ICourse | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter()

  console.log(course?.coursePreview)

  const handleEnrollNow = (courseId: string) => {
    // if (userData)
    router.push(`/checkout?step=1&id=${courseId}&showSignUp=false`, {
      scroll: false,
    });
  };

  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        const data = await getCourseByIdQuery(courseId)
        setCourse(data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching course:", error);
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [courseId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading course preview...</div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Course not found</div>
      </div>
    );
  }

  // Calculate total duration from chapters/sections
  const totalDuration = course?.chapters?.reduce((total, chapter) => {
    return total + (chapter.sections?.reduce((sectionTotal, section) => {
      return sectionTotal + (section.duration || 0);
    }, 0) || 0);
  }, 0) || 0;

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const totalSections = course?.chapters?.reduce((acc, ch) => acc + (ch.sections?.length || 0), 0) || 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section with Preview Video */}
      <div className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Course Info - Left Side */}
            <div className="lg:col-span-1">
              <h1 className="text-3xl font-bold mb-4">{course.title}</h1>
              <p className="text-gray-300 mb-6">{course.description}</p>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  <span>By {course.instructorName}</span>
                </div>
                {totalDuration > 0 && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    <span>{formatDuration(totalDuration)}</span>
                  </div>
                )}
                {course.level && (
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    <span>{course.level}</span>
                  </div>
                )}
                {course.enrollmentCount !== undefined && (
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    <span>{course.enrollmentCount} students enrolled</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-4">
                <span className="text-3xl font-bold">{formatPrice(course.price)}</span>
                <Button
                  size="lg"
                  className="bg-primary-700 hover:bg-primary-600 w-full"
                  onClick={() => handleEnrollNow(courseId as string)}
                >
                  Enroll Now
                </Button>
              </div>
            </div>

            {/* Video Preview - Right Side (Larger) */}
            <div className="lg:col-span-2">
              {course.coursePreview?.type === 'video' ? (
                <div className="bg-black rounded-lg overflow-hidden aspect-video shadow-2xl">
                  <video
                    src={course.coursePreview.url}
                    controls
                    className="w-full h-full"
                    poster={course.image}
                    preload="metadata"
                  >
                    Your browser does not support the video tag.
                  </video>
                  {course.coursePreview.title && (
                    <div className="bg-gray-800 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Video className="w-5 h-5 text-primary-400" />
                        <span className="font-semibold">{course.coursePreview.title}</span>
                        {course.coursePreview.duration && (
                          <span className="ml-auto text-sm text-gray-400">
                            {formatDuration(course.coursePreview.duration)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-black rounded-lg overflow-hidden aspect-video flex items-center justify-center">
                  <div className="text-center">
                    <Play className="w-20 h-20 text-white opacity-80 mx-auto mb-4" />
                    <p className="text-gray-400">No video preview available</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Course Content Overview */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-4">What You'll Learn</h2>
          <p className="text-gray-600 mb-6">
            This course includes {course?.chapters?.length || 0} chapters with {totalSections} sections covering all aspects of {course.title?.toLowerCase()}.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-primary-50 rounded-lg">
              <BookOpen className="w-8 h-8 text-primary-700 mx-auto mb-2" />
              <p className="font-semibold text-lg">{course?.chapters?.length || 0}</p>
              <p className="text-sm text-gray-600">Chapters</p>
            </div>
            <div className="text-center p-4 bg-primary-50 rounded-lg">
              <Video className="w-8 h-8 text-primary-700 mx-auto mb-2" />
              <p className="font-semibold text-lg">{totalSections}</p>
              <p className="text-sm text-gray-600">Sections</p>
            </div>
            <div className="text-center p-4 bg-primary-50 rounded-lg">
              <Clock className="w-8 h-8 text-primary-700 mx-auto mb-2" />
              <p className="font-semibold text-lg">{formatDuration(totalDuration)}</p>
              <p className="text-sm text-gray-600">Total Duration</p>
            </div>
          </div>
        </div>

        {/* Course Curriculum */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-6">Course Curriculum</h2>

          <div className="space-y-4">
            {course?.chapters?.map((chapter, index) => (
              <div key={chapter.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="bg-gradient-to-r from-primary-50 to-primary-100 px-6 py-4 border-l-4 border-primary-700">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 bg-primary-700 text-white rounded-full font-bold text-sm">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900">{chapter.title}</h3>
                      {chapter.description && (
                        <p className="text-sm text-gray-600 mt-1">{chapter.description}</p>
                      )}
                    </div>
                    <span className="text-sm text-gray-600 font-medium">
                      {chapter.sections?.length || 0} sections
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  <div className="space-y-3">
                    {chapter.sections?.map((section, sIndex) => (
                      <div
                        key={section.id}
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <span className="flex items-center justify-center w-6 h-6 bg-gray-200 text-gray-700 rounded text-xs font-semibold mt-1">
                          {sIndex + 1}
                        </span>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">{section.title}</h4>
                          {section.description && (
                            <p className="text-sm text-gray-600 mt-1">{section.description}</p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDuration(section.duration || 0)}
                            </span>
                            <span>{section.learningMaterials?.length || 0} materials</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instructor Section */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h3 className="text-2xl font-bold mb-4">About the Instructor</h3>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary-700 text-white rounded-full flex items-center justify-center text-2xl font-bold">
              {course.instructorName?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-lg font-semibold">{course.instructorName}</p>
              <p className="text-sm text-gray-600">Course Instructor</p>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        {(course.category || course.level || course.rating) && (
          <div className="bg-white rounded-lg shadow-md p-8">
            <h3 className="text-2xl font-bold mb-4">Course Details</h3>
            <div className="grid md:grid-cols-3 gap-6">
              {course.category && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Category</p>
                  <p className="font-semibold">{course.category}</p>
                </div>
              )}
              {course.level && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Level</p>
                  <p className="font-semibold">{course.level}</p>
                </div>
              )}
              {course.rating && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Rating</p>
                  <p className="font-semibold">{course.rating} ⭐</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CoursePreviews;
