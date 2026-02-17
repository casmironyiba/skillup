'use server';

import { adminDB as db } from '@/lib/firebase-services/firebaseAdminConfig';
import { IStudentFeedback, ISubmitFeedbackData } from '@/types/student';



/**
 * Get all courses a student is enrolled in
 */
export async function getStudentEnrolledCourses(studentId: string) {
  try {
    const enrollmentsRef = db
      .collection('enrolledCourses')
      .where('studentId', '==', studentId);

    const enrollmentsSnapshot = await enrollmentsRef.get();

    if (enrollmentsSnapshot.empty) {
      return [];
    }

    // Fetch course details for each enrollment
    const courses = await Promise.all(
      enrollmentsSnapshot.docs.map(async (doc) => {
        const enrollment = doc.data();
        const courseDoc = await db.collection('courses').doc(enrollment.courseId).get();
        const courseData = courseDoc.data();

        // Get instructor details
        const instructorDoc = await db.collection('users').doc(courseData?.instructorId).get();
        const instructorData = instructorDoc.data();

        return {
          id: courseDoc.id,
          title: courseData?.title || 'Unknown Course',
          code: courseData?.code || 'N/A',
          instructorName: instructorData?.name || 'Unknown Instructor',
          instructorAvatar: instructorData?.avatar,
        };
      })
    );

    return courses;
  } catch (error) {
    console.error('Error fetching student courses:', error);
    throw new Error('Failed to fetch enrolled courses');
  }
}

/**
 * Submit student feedback for a course
 */
export async function submitStudentFeedback(data: ISubmitFeedbackData) {
  console.log(data)
  try {
    // Get course details
    const courseDoc = await db.collection('courses').doc(data.courseId).get();
    const courseData = courseDoc.data();

    if (!courseData) {
      throw new Error('Course not found');
    }

    // Create feedback document
    const feedbackData = {
      studentId: data.studentId,
      studentName: data.isAnonymous ? 'Anonymous' : data.studentName,
      studentEmail: data.isAnonymous ? 'anonymous@hidden.com' : data.studentEmail,
      courseId: data.courseId,
      courseName: courseData.title,
      ...(courseData.code && { courseCode: courseData.code }),
      instructorId: courseData.instructorId,
      category: data.category,
      subject: data.subject,
      message: data.message,
      rating: data.rating || 0,
      sentiment: data.sentiment || 'neutral',
      isAnonymous: data.isAnonymous,
      status: 'submitted',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as ISubmitFeedbackData;

    const feedbackRef = await db.collection('student_feedback').add(feedbackData);

    // Send notification to instructor (optional)
    await db.collection('notifications').add({
      userId: courseData.instructorId,
      type: 'new_feedback',
      title: 'New Student Feedback',
      message: `New feedback received for ${courseData.code}: ${data.subject}`,
      courseId: data.courseId,
      feedbackId: feedbackRef.id,
      read: false,
      createdAt: new Date(),
    });

    return { success: true, feedbackId: feedbackRef.id };
  } catch (error) {
    console.error('Error submitting feedback:', error);
    throw new Error('Failed to submit feedback');
  }
}

/**
 * Get feedback history for a student
 */
export async function getStudentFeedbackHistory(studentId: string) {
  try {
    const feedbackRef = db
      .collection('student_feedback')
      .where('studentId', '==', studentId)
      .orderBy('createdAt', 'desc');

    const snapshot = await feedbackRef.get();

    if (snapshot.empty) {
      return [];
    }

    const feedbackList = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        courseId: data.courseId,
        courseName: `${data.courseCode} - ${data.courseName}`,
        category: data.category,
        subject: data.subject,
        message: data.message,
        rating: data.rating,
        sentiment: data.sentiment,
        isAnonymous: data.isAnonymous,
        status: data.status,
        createdAt: data.createdAt.toDate().toISOString(),
        response: data.response,
        responseAt: data.responseAt?.toDate?.()?.toISOString(),
      } as IStudentFeedback;
    });

    return feedbackList;
  } catch (error) {
    console.error('Error fetching feedback history:', error);
    throw new Error('Failed to fetch feedback history');
  }
}

/**
 * Get a single feedback item by ID
 */
export async function getFeedbackById(feedbackId: string, studentId: string) {
  try {
    const feedbackDoc = await db.collection('student_feedback').doc(feedbackId).get();
    const data = feedbackDoc.data();

    if (!data || data.studentId !== studentId) {
      throw new Error('Feedback not found or unauthorized');
    }

    return {
      id: feedbackDoc.id,
      ...data,
      createdAt: data.createdAt.toDate().toISOString(),
      responseAt: data.responseAt?.toDate?.()?.toISOString(),
    } as IStudentFeedback;
  } catch (error) {
    console.error('Error fetching feedback:', error);
    throw new Error('Failed to fetch feedback');
  }
}

/**
 * Delete a feedback (only if not yet reviewed/responded)
 */
export async function deleteStudentFeedback(feedbackId: string, studentId: string) {
  try {
    const feedbackDoc = await db.collection('student_feedback').doc(feedbackId).get();
    const data = feedbackDoc.data();

    if (!data || data.studentId !== studentId) {
      throw new Error('Feedback not found or unauthorized');
    }

    if (data.status !== 'submitted') {
      throw new Error('Cannot delete feedback that has been reviewed or responded to');
    }

    await db.collection('student_feedback').doc(feedbackId).delete();

    return { success: true };
  } catch (error) {
    console.error('Error deleting feedback:', error);
    throw new Error('Failed to delete feedback');
  }
}

/**
 * Get all feedback for a course (instructor view)
 */
export async function getCourseFeedback(courseId: string, instructorId: string) {
  try {
    // Verify instructor teaches this course
    const courseDoc = await db.collection('courses').doc(courseId).get();
    const courseData = courseDoc.data();

    if (!courseData || courseData.instructorId !== instructorId) {
      throw new Error('Unauthorized: You do not teach this course');
    }

    const feedbackRef = db
      .collection('student_feedback')
      .where('courseId', '==', courseId)
      .orderBy('createdAt', 'desc');

    const snapshot = await feedbackRef.get();

    if (snapshot.empty) {
      return [];
    }

    const feedbackList = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        studentId: data.isAnonymous ? 'anonymous' : data.studentId,
        studentName: data.studentName,
        studentEmail: data.studentEmail,
        category: data.category,
        subject: data.subject,
        message: data.message,
        rating: data.rating,
        sentiment: data.sentiment,
        isAnonymous: data.isAnonymous,
        status: data.status,
        createdAt: data.createdAt.toDate().toISOString(),
        response: data.response,
        responseAt: data.responseAt?.toDate?.()?.toISOString(),
      };
    });

    return feedbackList;
  } catch (error) {
    console.error('Error fetching course feedback:', error);
    throw new Error('Failed to fetch course feedback');
  }
}

/**
 * Respond to student feedback (instructor action)
 */
export async function respondToFeedback(
  feedbackId: string,
  instructorId: string,
  response: string
) {
  try {
    const feedbackDoc = await db.collection('student_feedback').doc(feedbackId).get();
    const feedbackData = feedbackDoc.data();

    if (!feedbackData) {
      throw new Error('Feedback not found');
    }

    // Verify instructor teaches this course
    const courseDoc = await db.collection('courses').doc(feedbackData.courseId).get();
    const courseData = courseDoc.data();

    if (!courseData || courseData.instructorId !== instructorId) {
      throw new Error('Unauthorized: You do not teach this course');
    }

    // Update feedback with response
    await db.collection('student_feedback').doc(feedbackId).update({
      response,
      responseAt: new Date(),
      respondedBy: instructorId,
      status: 'responded',
      updatedAt: new Date(),
    });

    // Send notification to student (if not anonymous)
    if (!feedbackData.isAnonymous) {
      await db.collection('notifications').add({
        userId: feedbackData.studentId,
        type: 'feedback_response',
        title: 'Instructor Responded to Your Feedback',
        message: `Your instructor has responded to your feedback for ${feedbackData.courseCode}`,
        courseId: feedbackData.courseId,
        feedbackId,
        read: false,
        createdAt: new Date(),
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error responding to feedback:', error);
    throw new Error('Failed to respond to feedback');
  }
}

/**
 * Mark feedback as reviewed (instructor action)
 */
export async function markFeedbackAsReviewed(feedbackId: string, instructorId: string) {
  try {
    const feedbackDoc = await db.collection('student_feedback').doc(feedbackId).get();
    const feedbackData = feedbackDoc.data();

    if (!feedbackData) {
      throw new Error('Feedback not found');
    }

    // Verify instructor teaches this course
    const courseDoc = await db.collection('courses').doc(feedbackData.courseId).get();
    const courseData = courseDoc.data();

    if (!courseData || courseData.instructorId !== instructorId) {
      throw new Error('Unauthorized: You do not teach this course');
    }

    await db.collection('student_feedback').doc(feedbackId).update({
      status: 'reviewed',
      reviewedBy: instructorId,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    });

    return { success: true };
  } catch (error) {
    console.error('Error marking feedback as reviewed:', error);
    throw new Error('Failed to mark feedback as reviewed');
  }
}

/**
 * Get feedback statistics for a course
 */
export async function getCourseFeedbackStatistics(courseId: string, instructorId: string) {
  try {
    // Verify instructor teaches this course
    const courseDoc = await db.collection('courses').doc(courseId).get();
    const courseData = courseDoc.data();

    if (!courseData || courseData.instructorId !== instructorId) {
      throw new Error('Unauthorized: You do not teach this course');
    }

    const feedbackRef = db
      .collection('student_feedback')
      .where('courseId', '==', courseId);

    const snapshot = await feedbackRef.get();

    const feedbackList = snapshot.docs.map(doc => doc.data());

    return {
      total: feedbackList.length,
      submitted: feedbackList.filter(f => f.status === 'submitted').length,
      reviewed: feedbackList.filter(f => f.status === 'reviewed').length,
      responded: feedbackList.filter(f => f.status === 'responded').length,
      averageRating: feedbackList.reduce((sum, f) => sum + (f.rating || 0), 0) / feedbackList.length || 0,
      sentimentBreakdown: {
        positive: feedbackList.filter(f => f.sentiment === 'positive').length,
        neutral: feedbackList.filter(f => f.sentiment === 'neutral').length,
        negative: feedbackList.filter(f => f.sentiment === 'negative').length,
      },
      categoryBreakdown: feedbackList.reduce((acc, f) => {
        acc[f.category] = (acc[f.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
  } catch (error) {
    console.error('Error fetching feedback statistics:', error);
    throw new Error('Failed to fetch feedback statistics');
  }
}
