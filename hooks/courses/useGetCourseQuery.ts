import { getCourseQuery, getCoursesQuery } from "@/actions/courses/getCoursesQuery";
import { ICourse } from "@/types/user";
import { auth, db } from "@/lib/firebase-services/firebaseConfig";
import { useCallback, useEffect, useState } from "react";
import { useAuthState } from "react-firebase-hooks/auth";
import { collection, getDocs, onSnapshot, query, where } from "firebase/firestore";

function useGetCourseQuery(courseId: string) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchCourse = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getCourseQuery(courseId);
      setData(result);
    } catch (err: any) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    if (courseId) fetchCourse();
  }, [courseId, fetchCourse]);

  return { data, isLoading, error, refetch: fetchCourse };
}

function useGetCoursesQuery(category?: string) {
  const [courses, setCourses] = useState<ICourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCourses = async () => {
      setIsLoading(true);
      try {
        const data = await getCoursesQuery(category);
        console.log(data)
        setCourses(data as ICourse[]);
      } catch (err: any) {
        setError(err.message ?? "Failed to fetch courses");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, [category]);

  return { courses, isLoading, error };
}



function useGetInstructorCoursesQuery(category?: string) {
  const [courses, setCourses] = useState<ICourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, loading] = useAuthState(auth); // Get current user

  useEffect(() => {
    // Don't fetch if user is still loading or not authenticated
    if (loading || !user) {
      setIsLoading(false);
      return;
    }

    const fetchInstructorCourses = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const coursesRef = collection(db, 'courses');
        
        // Build query to get courses for current instructor
        let coursesQuery = query(
          coursesRef, 
          where('instructorId', '==', user.uid)
        );
        
        // Add category filter if provided
        if (category) {
          coursesQuery = query(
            coursesRef,
            where('instructorId', '==', user.uid),
            where('category', '==', category)
          );
        }

        const querySnapshot = await getDocs(coursesQuery);
        const coursesData: ICourse[] = [];
        
        querySnapshot.forEach((doc) => {
          coursesData.push({
            id: doc.id,
            ...doc.data()
          } as ICourse);
        });

        setCourses(coursesData);
      } catch (err: any) {
        console.error('Error fetching instructor courses:', err);
        setError(err.message ?? "Failed to fetch instructor courses");
      } finally {
        setIsLoading(false);
      }
    };

    fetchInstructorCourses();
  }, [user, loading, category]);

  return { courses, isLoading, error };
}

// Alternative version with real-time updates using onSnapshot
function useGetInstructorCoursesQueryRealtime(category?: string) {
  const [courses, setCourses] = useState<ICourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, loading] = useAuthState(auth);

  useEffect(() => {
    if (loading || !user) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const coursesRef = collection(db, 'courses');
    
    // Build query
    let coursesQuery = query(
      coursesRef, 
      where('instructorId', '==', user.uid)
    );
    
    if (category) {
      coursesQuery = query(
        coursesRef,
        where('instructorId', '==', user.uid),
        where('category', '==', category)
      );
    }

    // Set up real-time listener
    const unsubscribe = onSnapshot(
      coursesQuery,
      (querySnapshot) => {
        const coursesData: ICourse[] = [];
        querySnapshot.forEach((doc) => {
          coursesData.push({
            id: doc.id,
            ...doc.data()
          } as ICourse);
        });
        setCourses(coursesData);
        setIsLoading(false);
      },
      (err) => {
        console.error('Error listening to courses:', err);
        setError(err.message ?? "Failed to listen to courses");
        setIsLoading(false);
      }
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [user, loading, category]);

  return { courses, isLoading, error };
}

export {useGetCourseQuery,useGetCoursesQuery,useGetInstructorCoursesQuery,useGetInstructorCoursesQueryRealtime}
