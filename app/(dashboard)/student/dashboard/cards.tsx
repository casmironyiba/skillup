import { ICourse } from "@/types/course";
import { BookmarkPlus, BookOpen, MoreVertical, Play, Star, TrendingUp } from "lucide-react"

interface StatCardProps {
  title:string;
  value:any;
  icon:any;
  color:string;
  subtitle:any;
  trend:any
}

const StatCard = ({ title, value, icon: Icon, color, subtitle, trend }:StatCardProps) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      {trend && (
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-xs text-green-600 flex items-center gap-1">
            <TrendingUp size={12} />
            {trend}
          </div>
        </div>
      )}
    </div>
    <div className="mt-4">
      {!trend && <h3 className="text-2xl font-bold text-gray-900">{value}</h3>}
      <p className="text-gray-600 font-medium">{title}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  </div>
)

const CourseCard = ({ course }:{course:ICourse}) => {
  const difficultyColors = {
    Beginner: 'bg-green-100 text-green-800',
    Intermediate: 'bg-yellow-100 text-yellow-800',
    Advanced: 'bg-red-100 text-red-800'
  }

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-1">{course.title}</h3>
          <p className="text-sm text-gray-600 mb-2">by {course.instructorName}</p>
          <div className="flex items-center gap-3">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${difficultyColors[course.level]}`}>
              {course.level}
            </span>
            <div className="flex items-center gap-1">
              <Star size={14} className="text-yellow-400 fill-current" />
              <span className="text-sm font-medium">{course.rating}</span>
            </div>
          </div>
        </div>
        <button className="text-gray-400 hover:text-gray-600">
          <MoreVertical size={16} />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Progress</span>
            <span className="font-medium">{course.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div 
              className="bg-blue-500 h-3 rounded-full transition-all duration-300" 
              style={{ width: `${course.progress}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{course.completedLessons}/{course.totalLessons} lessons</span>
            <span>{course.timeLeft} left</span>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-3">
          <p className="text-sm text-gray-600 mb-1">Next lesson:</p>
          <p className="font-medium text-gray-900">{course.nextLesson}</p>
        </div>

        <div className="flex gap-2">
          <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
            <Play size={14} />
            Continue Learning
          </button>
          <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <BookmarkPlus size={16} className="text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  )
}

const RecommendationCard = ({ course }:{course:ICourse}) => (
  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
    <div className="flex items-start gap-3">
      <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
        <BookOpen size={20} className="text-gray-600" />
      </div>
      <div className="flex-1">
        <h4 className="font-semibold text-gray-900 mb-1">{course.title}</h4>
        <p className="text-sm text-gray-600 mb-2">by {course.instructorName}</p>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex items-center gap-1">
            <Star size={12} className="text-yellow-400 fill-current" />
            <span className="text-sm">{course.rating}</span>
          </div>
          <span className="text-sm text-gray-500">{course?.students?.toLocaleString()} students</span>
          <span className="text-sm text-gray-500">{course.duration}</span>
        </div>
        <p className="text-xs text-blue-600 mb-3">{course.reason}</p>
        <button className="w-full bg-blue-600 text-white py-2 px-3 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
          Enroll Now
        </button>
      </div>
    </div>
  </div>
)
export {StatCard,CourseCard,RecommendationCard}
