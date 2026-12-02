import Course from '@/models/Course'
import mongoose from 'mongoose'
import User from '@/models/User'


// Strictly "this user is enrolled as a student" (call connectDB() first)
export async function isEnrolledStudent(userId: string, courseId: string): Promise<boolean> {
  const uid = new mongoose.Types.ObjectId(userId)
  const cid = new mongoose.Types.ObjectId(courseId)
  const hit = await Course.collection.findOne(
    { _id: cid, 'enrolledStudents.userId': { $in: [userId, uid] } },
    { projection: { _id: 1 } }
  )
  return !!hit
}
// import mongoose from 'mongoose'
// import Course from '@/models/Course' // adjust to your path
//
// // Call connectDB() first. Students must be enrolled; the course's instructor and admins may also open it.
export async function canAccessCourse(userId: string, courseId: string): Promise<boolean> {
  const uid = new mongoose.Types.ObjectId(userId)
  const cid = new mongoose.Types.ObjectId(courseId)

  const hit = await Course.collection.findOne(
    {
      _id: cid,
      $or: [
        { 'enrolledStudents.userId': { $in: [userId, uid] } },
        { instructorId: { $in: [userId, uid] } },
      ],
    },
    { projection: { _id: 1 } }
  )
  if (hit) return true

  const user = await User.findById(userId).select('userType isActive').lean<any>()
  return user?.userType === 'admin' && user.isActive !== false
}
