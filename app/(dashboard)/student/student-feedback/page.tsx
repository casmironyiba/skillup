'use client'
import StudentFeedbackForm from '@/components/StudentFeedbackForm';
import { useAuth } from '@/context/AuthContext';

export default function StudentFeedbackPage() {
  // Get authenticated user session
  const { user, userData } = useAuth()

  // Redirect if not logged in
  return (
    <div className="min-h-screen">
      <StudentFeedbackForm
        // studentId={user?.id as string}
        studentName={userData?.name as string}
        studentEmail={user?.email as string}
      />
    </div>
  );
}


