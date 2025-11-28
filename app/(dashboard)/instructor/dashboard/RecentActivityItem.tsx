import { Bell, CheckCircle2, MessageSquare, Star, Users } from "lucide-react"
import React from "react"

interface RecentActivityItemProps {
  recentActivity?: {
    id?: string
    type?: "enrollment" | "completion" | "review" | "question"
    student?: string
    course?: string
    time: string
    rating?: number
  }
}

const RecentActivityItem: React.FC<RecentActivityItemProps> = ({ recentActivity }) => {
  if (!recentActivity) {
    return (
      <div className="p-3 text-sm text-gray-500 text-center">
        No activities
      </div>
    )
  }

  const getRecentActivityIcon = (type?: string) => {
    switch (type) {
      case "enrollment":
        return <Users size={16} className="text-blue-500" />
      case "completion":
        return <CheckCircle2 size={16} className="text-green-500" />
      case "review":
        return <Star size={16} className="text-yellow-500" />
      case "question":
        return <MessageSquare size={16} className="text-purple-500" />
      default:
        return <Bell size={16} className="text-gray-500" />
    }
  }

  const getActivityText = () => {
    if (!recentActivity.type || !recentActivity.course) {
      return "Recent activity"
    }

    const { type, course, rating } = recentActivity

    switch (type) {
      case "review":
        return `Rated "${course}" ${rating || 0} stars`
      case "question":
        return `Asked a question in "${course}"`
      case "enrollment":
        return `Enrolled in "${course}"`
      case "completion":
        return `Completed "${course}"`
      default:
        return `Activity in "${course}"`
    }
  }

  return (
    <div className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
      <div className="flex-shrink-0">
        {getRecentActivityIcon(recentActivity.type)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {recentActivity.student || "Unknown student"}
        </p>
        <p className="text-sm text-gray-500 truncate">{getActivityText()}</p>
      </div>
      <div className="text-xs text-gray-400">{recentActivity.time}</div>
    </div>
  )
}

export default RecentActivityItem


// import { Bell, CheckCircle2, MessageSquare, Star, Users } from "lucide-react"
// import React from 'react'
//
// interface RecentActivityItemProps {
//   recentActivity: {
//     id?: string
//     type?: 'enrollment' | 'completion' | 'review' | 'question'
//     student?: string
//     course?: string
//     time: string
//     rating?: number
//   }
// }
//
// const RecentActivityItem: React.FC<RecentActivityItemProps> = ({ recentActivity }) => {
//   const getRecentActivityIcon = (type?: string) => {
//     switch (type) {
//       case 'enrollment': return <Users size={16} className="text-blue-500" />
//       case 'completion': return <CheckCircle2 size={16} className="text-green-500" />
//       case 'review': return <Star size={16} className="text-yellow-500" />
//       case 'question': return <MessageSquare size={16} className="text-purple-500" />
//       default: return <Bell size={16} className="text-gray-500" />
//     }
//   }
//
//   const getActivityText = () => {
//     if (!recentActivity.type || !recentActivity.course) {
//       return 'Recent activity'
//     }
//
//     const { type, course, rating } = recentActivity
//     
//     switch (type) {
//       case 'review':
//         return `Rated "${course}" ${rating || 0} stars`
//       case 'question':
//         return `Asked a question in "${course}"`
//       case 'enrollment':
//         return `Enrolled in "${course}"`
//       case 'completion':
//         return `Completed "${course}"`
//       default:
//         return `Activity in "${course}"`
//     }
//   }
//
//   return (
//     <div className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
//       <div className="flex-shrink-0">
//         {getRecentActivityIcon(recentActivity.type)}
//       </div>
//       <div className="flex-1 min-w-0">
//         <p className="text-sm font-medium text-gray-900 truncate">
//           {recentActivity.student || 'Unknown student'}
//         </p>
//         <p className="text-sm text-gray-500 truncate">
//           {getActivityText()}
//         </p>
//       </div>
//       <div className="text-xs text-gray-400">
//         {recentActivity.time}
//       </div>
//     </div>
//   )
// }
//
// export default RecentActivityItem
