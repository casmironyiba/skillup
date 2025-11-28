// app/courses/[id]/page.tsx
import { CoursePurchase } from '@/components/CoursePurchase';
import { getCourseById } from '@/lib/firebase-services/courses';
import { notFound } from 'next/navigation';

interface CoursePageProps {
  params: { id: string };
}

export default async function CoursePage({ params }: CoursePageProps) {
  const course = await getCourseById(params.id);

  if (!course) {
    notFound();
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h1 className="text-3xl font-bold mb-4">{course.title}</h1>
            <p className="text-gray-600 mb-6">{course.description}</p>
            
            {course.image && (
              <img 
                src={course.imageUrl} 
                alt={course.title}
                className="w-full h-64 object-cover rounded-lg mb-6"
              />
            )}

            <div className="prose max-w-none">
              <h2>What you'll learn</h2>
              <ul>
                <li>Complete understanding of the subject</li>
                <li>Hands-on practical experience</li>
                <li>Real-world applications</li>
                <li>Industry best practices</li>
              </ul>

              <h2>Course Details</h2>
              <p>Instructor: {course.instructorName}</p>
              {course.duration && <p>Duration: {course.duration}</p>}
              {course.level && <p>Level: {course.level}</p>}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <CoursePurchase course={course} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
