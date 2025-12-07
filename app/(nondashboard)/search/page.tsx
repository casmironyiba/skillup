"use client";

import Loading from "@/components/Loading";
import { useGetCoursesQuery } from "@/hooks/courses/useGetCourseQuery";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import CourseCardSearch from "@/components/CourseCardSearch";
import SelectedCourse from "./SelectedCourse";
import { ICourse } from "@/types/user";
// import { useAuth } from "@/context/AuthContext";

const Search = () => {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  // const { user, userData } = useAuth()
  const { courses, isLoading, error } = useGetCoursesQuery();
  const [selectedCourse, setSelectedCourse] = useState<ICourse | null>(null);
  const router = useRouter();
  console.log(courses)
  useEffect(() => {
    if (courses) {
      if (id) {
        const course = courses.find((c) => c.id === id);
        setSelectedCourse(course || courses[0]);
      } else {
        setSelectedCourse(courses[0]);
      }
    }
  }, [courses, id]);

  if (isLoading) return <Loading />;
  if (error || !courses) return <div>Failed to fetch courses</div>;

  const handleCourseSelect = (course: ICourse) => {
    // Check if user is already enrolled in this course
    // const isEnrolled = course.enrolledStudents?.some((enrollment) => enrollment.userId === user?.uid);
    //
    // if (isEnrolled) {
    //   // router.push('/alreadyenrolledcourses');
    //   console.log('User already enrolled in course:', course.id);
    //   return; // Exit early if already enrolled
    // }

    setSelectedCourse(course);
    router.push(`/search?id=${course.id}`, {
      scroll: false,
    });
  };

  const handleEnrollNow = (courseId: string) => {
    // if (userData)
    router.push(`/checkout?step=1&id=${courseId}&showSignUp=false`, {
      scroll: false,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="search"
    >
      {courses.filter((course) => course.status === 'Approved').length < 1 ? (
        <div className="search__no-courses">
          <h2>No courses available</h2>
          <p>Please check back later for new courses.</p>
        </div>
      ) : (
        <>
          <h1 className="search__title">List of available courses</h1>
          <h2 className="search__subtitle">
            {courses.filter((course) => course.status ==='Approved').length} courses available
          </h2>
          <div className="search__content">
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="search__courses-grid"
            >
              {courses
                .filter((course) => course.status === 'Approved')
                .map((course) => (
                  <CourseCardSearch
                    key={course.id}
                    course={course}
                    isSelected={selectedCourse?.id === course.id}
                    onClick={() => handleCourseSelect(course)}
                  />
                ))}
            </motion.div>
            {selectedCourse && (
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="search__selected-course"
              >
                <SelectedCourse
                  course={selectedCourse}
                  handleEnrollNow={handleEnrollNow}
                />
              </motion.div>
            )}
          </div>
        </>
      )}
    </motion.div>
  );
};

export default Search;
