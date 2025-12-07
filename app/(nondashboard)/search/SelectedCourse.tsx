import AccordionSections from "@/components/AccordionSections";
import { Button } from "@/components/ui/button";
import Linker from "@/components/ui/linker";
import { useAuth } from "@/context/AuthContext";
import { formatPrice } from "@/lib/utils";
import { ISelectedCourseProps } from "@/types/user";
import React from "react";

const SelectedCourse = ({ course, handleEnrollNow }: ISelectedCourseProps) => {
  const { user } = useAuth();
  console.log(course.enrolledStudents)
  console.log(user)
  return (
    <div className="selected-course">
      <div>
        <h3 className="selected-course__title">{course.title}</h3>
        <p className="selected-course__author">
          By {course.instructorName} |{" "}
          <span className="selected-course__enrollment-count">
            {course?.enrolledStudents?.length}
          </span>
        </p>
      </div>

      <div className="selected-course__content">
        <p className="selected-course__description">{course.description}</p>

        <div className="selected-course__sections">
          <h4 className="selected-course__sections-title">Course Content</h4>
          <AccordionSections chapters={course.chapters} />
        </div>

        <div className="selected-course__footer">
          <span className="selected-course__price">
            {formatPrice(course.price)}
          </span>

          <span className="w-[80px] h-[22px] rounded-md  bg-yellow-500 text-center  hover:bg-green-500 hover:scale-150 transition-transform ">
            <Linker href={`/coursepreviews/${course.id}`} className='color-blue-500 '>Previews</Linker>
          </span>

          {course.enrolledStudents?.find((student) => student.studentEmail === user?.email) ? (
            <span className="text-primary-700 font-semibold">Enrolled</span>
          ) : (
            <Button
              onClick={() => handleEnrollNow(course.id as string)}
              className="bg-primary-700 hover:bg-primary-600"
            >
              Enroll Now
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SelectedCourse;
