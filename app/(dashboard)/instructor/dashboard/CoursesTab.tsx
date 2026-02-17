import Linker from '@/components/ui/linker'
import CourseCard from './CourseCard'
import { ICourse } from '@/types/user'
import { FC } from 'react'
import { Plus } from 'lucide-react'

interface Prop {
  courses: ICourse[]
}

const CoursesTab: FC<Prop> = ({ courses }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {/* Show courses if available */}
      {courses && courses.length > 0 && courses.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
      
      {/* Add New Course Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border-2 border-dashed border-gray-300 hover:border-blue-500 transition-colors cursor-pointer">
        <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <Plus size={24} className="text-blue-600" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Create New Course</h3>
          <p className="text-gray-600 text-sm mb-4">Start building your next amazing course</p>
          <Linker
            href="/instructor/createcourse"
            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Get Started
          </Linker>
        </div>
      </div>
    </div>
  )
}

export default CoursesTab

