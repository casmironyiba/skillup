import Linker from "@/components/ui/linker"
import { ICourse } from "@/types/user"
import { Book, Clock, Download, Eye, MoreVertical, Star, Users } from "lucide-react"

interface CourseCardProps {
  course: ICourse
}

const CourseCard: React.FC<CourseCardProps> = ({ course }) => {
  const statusColors = {
    Draft: 'bg-yellow-100 text-yellow-800',
    Pending: 'bg-blue-100 text-blue-800',
    Approved: 'bg-blue-100 text-blue-800',
    Rejected: 'bg-blue-100 text-blue-800',
    Edited: 'bg-blue-100 text-blue-800',
    Published: 'bg-green-100 text-green-800',
  }

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-2">{course.title}</h3>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span className="flex items-center gap-1">
              <Users size={14} />
              {course.enrolledStudents} students
            </span>
            <span className="flex items-center gap-1">
              <Clock size={14} />
              {course.duration}
            </span>
            <span className="flex items-center gap-1">
              <Book size={14} />
              {course.totalLessons} lessons
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[course.status]}`}>
            {course.status}
          </span>
          <button className="text-gray-400 hover:text-gray-600">
            <MoreVertical size={16} />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Completion Rate</span>
          <span className="font-medium">{course.progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${course.progress}%` }}
          ></div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <Star size={16} className="text-yellow-400 fill-current" />
            <span className="font-medium">{course.rating}</span>
            <span className="text-sm text-gray-500">rating</span>
          </div>
          <span className="font-semibold text-green-600">
            ${course.revenue?.toLocaleString()}
          </span>
        </div>

        <div className="flex gap-2 pt-3">
          <Linker href={`/instructor/courses/${course.id}`} className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            Edit Course
          </Linker>
          <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Eye size={16} className="text-gray-600" />
          </button>
          <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Download size={16} className="text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default CourseCard

