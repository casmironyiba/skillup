export function useGetInstructorCoursesQuery(category?: string) {
  // const [courses, setCourses] = useSta<ICourse[]>([])
  // const [isLoading, setIsLoading] = useState(true)
  // const [error, setError] = useState<string | null>(null)
  // const [user, loading] = useAuthState(auth)
  //
  // useEffect(() => {
  //   if (loading || !user) {
  //     setIsLoading(false)
  //     return
  //   }
  //
  //   const fetchInstructorCourses = async () => {
  //     setIsLoading(true)
  //     setError(null)
  //
  //     try {
  //       const coursesRef = collection(db, 'courses')
  //
  //       // Build query to get courses for current instructor
  //       let coursesQuery = query(
  //         coursesRef,
  //         where('instructorId', '==', user.uid)
  //       )
  //
  //       // Add category filter if provided
  //       if (category) {
  //         coursesQuery = query(
  //           coursesRef,
  //           where('instructorId', '==', user.uid),
  //           where('category', '==', category)
  //         )
  //       }
  //
  //       const querySnapshot = await getDocs(coursesQuery)
  //       const coursesData: ICourse[] = []
  //
  //       querySnapshot.forEach((doc) => {
  //         coursesData.push({
  //           id: doc.id,
  //           ...doc.data()
  //         } as ICourse)
  //       })
  //
  //       setCourses(coursesData)
  //     } catch (err: any) {
  //       console.error('Error fetching instructor courses:', err)
  //       setError(err.message ?? "Failed to fetch instructor courses")
  //     } finally {
  //       setIsLoading(false)
  //     }
  //   }
  //
  //   fetchInstructorCourses()
  // }, [user, loading, category])
  //
  // return { courses, isLoading, error }
}
