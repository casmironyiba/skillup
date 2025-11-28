"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search,
  Filter,
  Grid3X3,
  LayoutList,
  BookOpen,
  TrendingUp,
  Clock,
  Users,
  Star,
  Plus,
  RefreshCcw,
  BookmarkPlus,
  Play,
  Award,
  Target,
  Zap
} from "lucide-react";
import CourseCard from "@/components/CourseCard";
import Loading from "@/components/Loading";
import { useAuth } from "@/context/AuthContext";
import  useUserEnrolledCourses  from "@/hooks/courses/useUserEnrolledCourses";
import { ICourse } from "@/types/user";

const Courses = () => {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState("recent");
  const [showFilters, setShowFilters] = useState(false);
  console.log(user)
  
  const {
    data: courses,
    isLoading: coursesLoading,
    isError,
    error,
  } = useUserEnrolledCourses(user?.uid);

  // Get unique categories for filter dropdown
  const categories = useMemo(() => {
    if (!courses) return [];
    const uniqueCategories = [...new Set(courses.map(course => course.category))];
    return uniqueCategories.filter(Boolean);
  }, [courses]);

  // Calculate user stats
  const userStats = useMemo(() => {
    if (!courses) return { totalCourses: 0, completedCourses: 0, totalHours: 0, averageProgress: 0 };
    
    const totalCourses = courses.length;
    // Mock completion data - replace with your actual progress tracking
    const completedCourses = Math.floor(totalCourses * 0.3);
    const totalHours = courses.reduce((acc, course) => {
      const estimatedHours = course.chapters?.reduce((chapterAcc, chapter) => 
        chapterAcc + (chapter.sections?.length || 0) * 0.5, 0
      ) || 2;
      return acc + estimatedHours;
    }, 0);
    const averageProgress = totalCourses > 0 ? Math.floor(Math.random() * 40 + 30) : 0;

    return { totalCourses, completedCourses, totalHours: Math.round(totalHours), averageProgress };
  }, [courses]);

  const filteredAndSortedCourses = useMemo(() => {
    if (!courses) return [];
    
    let filtered = courses.filter((course) => {
      const matchesSearch = course?.title?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
        course.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course?.instructorName?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === "all" || course.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });

    // Sort courses
    switch (sortBy) {
      case "alphabetical":
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "instructor":
        filtered.sort((a, b) => a.instructorName.localeCompare(b.instructorName));
        break;
      case "category":
        filtered.sort((a, b) => (a.category || "").localeCompare(b.category || ""));
        break;
      case "price":
        filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      default:
        // Keep original order for "recent"
        break;
    }

    return filtered;
  }, [courses, searchTerm, selectedCategory, sortBy]);

  const handleGoToCourse = (course: ICourse) => {
    if (
      course.chapters &&
      course.chapters.length > 0 &&
      course.chapters[0].sections.length > 0
    ) {
      const firstChapter = course.chapters[0];
      const firstSection = firstChapter.sections[0];
      router.push(
        `/student/courses/${course.id}/chapters/${firstChapter.id}`,
        {
          scroll: false,
        }
      );


      // router.push(
      //   `/student/courses/${course.id}/chapters/${firstChapter.id}/sections/${firstSection.id}`,
      //   { scroll: false }
      // );
    } else {
      router.push(`/student/courses/${course.id}`, { scroll: false });
    }
  };

  const handleRetry = () => {
    window.location.reload();
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCategory("all");
    setSortBy("recent");
  };

  // Loading state
  if (authLoading || coursesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
        <div className="flex items-center justify-center min-h-screen">
          <Loading />
        </div>
      </div>
    );
  }

  // Authentication required
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
        <div className="flex items-center justify-center min-h-screen">
          <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Authentication Required</h2>
            <p className="text-gray-600 mb-6">Please sign in to access your personalized learning dashboard.</p>
            <Button 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              onClick={() => router.push('/auth/signin')}
            >
              Sign In to Continue
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
        <div className="flex items-center justify-center min-h-screen">
          <Card className="p-12 text-center max-w-md mx-auto shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <RefreshCcw className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-red-600 mb-3">Something went wrong</h2>
            <p className="text-gray-600 mb-6">
              {error || "Failed to load your courses. Please try again."}
            </p>
            <Button 
              onClick={handleRetry}
              className="bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700"
            >
              <RefreshCcw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // No courses state
  if (!courses || courses.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
        <div className="max-w-7xl mx-auto px-6 py-12">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-3 bg-white/60 backdrop-blur-sm rounded-full px-6 py-3 mb-6 shadow-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
              <span className="text-lg font-semibold text-gray-900">My Learning Journey</span>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Start Your Learning Adventure</h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Discover amazing courses and begin your journey to mastering new skills
            </p>
          </div>

          {/* Empty State */}
          <Card className="max-w-2xl mx-auto p-16 text-center shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-8">
              <Plus className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">No Courses Yet</h2>
            <p className="text-gray-600 mb-8 text-lg">
              You haven't enrolled in any courses yet. Browse our catalog to find courses that match your interests and goals.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                onClick={() => router.push('/search')}
              >
                <Search className="w-5 h-5 mr-2" />
                Browse Courses
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-blue-200 text-blue-600 hover:bg-blue-50"
                onClick={() => router.push('/categories')}
              >
                <Filter className="w-5 h-5 mr-2" />
                Explore Categories
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // No filtered results
  if (filteredAndSortedCourses.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Header with Stats */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">My Courses</h1>
                <p className="text-gray-600">Continue your learning journey</p>
              </div>
              <div className="flex items-center gap-4">
                <Badge variant="secondary" className="px-4 py-2">
                  <BookOpen className="w-4 h-4 mr-2" />
                  {userStats.totalCourses} Enrolled
                </Badge>
                <Badge variant="secondary" className="px-4 py-2">
                  <Award className="w-4 h-4 mr-2" />
                  {userStats.completedCourses} Completed
                </Badge>
              </div>
            </div>

            {/* Search and Filters */}
            <Card className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search courses..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white/80"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full lg:w-48 bg-white/80">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </div>

          {/* No Results */}
          <Card className="max-w-2xl mx-auto p-16 text-center shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">No Courses Match Your Filters</h2>
            <p className="text-gray-600 mb-8">
              Try adjusting your search term or category filter to find what you're looking for.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={clearFilters} className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600">
                <RefreshCcw className="w-4 h-4 mr-2" />
                Clear All Filters
              </Button>
              <Button variant="outline" onClick={() => router.push('/courses')}>
                <Plus className="w-4 h-4 mr-2" />
                Browse More Courses
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // Main courses view
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header with Stats */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">My Learning Dashboard</h1>
              <p className="text-gray-600">Continue your journey to mastery</p>
            </div>
            <Button 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 mt-4 lg:mt-0"
              onClick={() => router.push('/search')}
            >
              <Plus className="w-4 h-4 mr-2" />
              Enroll in More Courses
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{userStats.totalCourses}</p>
                  <p className="text-sm text-gray-600">Enrolled Courses</p>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{userStats.completedCourses}</p>
                  <p className="text-sm text-gray-600">Completed</p>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{userStats.totalHours}h</p>
                  <p className="text-sm text-gray-600">Learning Time</p>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{userStats.averageProgress}%</p>
                  <p className="text-sm text-gray-600">Avg Progress</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card className="p-6 bg-white/60 backdrop-blur-sm border-0 shadow-lg">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search by course name, instructor, or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-white/80"
                />
              </div>
              
              <div className="flex gap-3">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-40 bg-white/80">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-32 bg-white/80">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recent">Recent</SelectItem>
                    <SelectItem value="alphabetical">A-Z</SelectItem>
                    <SelectItem value="instructor">Instructor</SelectItem>
                    <SelectItem value="category">Category</SelectItem>
                    <SelectItem value="price">Price</SelectItem>
                  </SelectContent>
                </Select>

                <div className="flex rounded-lg border border-gray-200 bg-white/80">
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className="rounded-r-none"
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                    className="rounded-l-none"
                  >
                    <LayoutList className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Active Filters */}
            {(searchTerm || selectedCategory !== "all" || sortBy !== "recent") && (
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-200">
                <span className="text-sm text-gray-600">Active filters:</span>
                {searchTerm && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                    Search: "{searchTerm}"
                  </Badge>
                )}
                {selectedCategory !== "all" && (
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    Category: {selectedCategory}
                  </Badge>
                )}
                {sortBy !== "recent" && (
                  <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                    Sort: {sortBy}
                  </Badge>
                )}
                <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-2">
                  <RefreshCcw className="w-3 h-3 mr-1" />
                  Clear
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold text-gray-900">
              {filteredAndSortedCourses.length} Course{filteredAndSortedCourses.length !== 1 ? 's' : ''}
            </h2>
            {(searchTerm || selectedCategory !== "all") && (
              <Badge variant="outline" className="bg-white/80">
                Filtered from {courses.length} total
              </Badge>
            )}
          </div>
        </div>

        {/* Courses Grid */}
        <div className={
          viewMode === "grid" 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" 
            : "space-y-6"
        }>
          {filteredAndSortedCourses.map((course, index) => (
            <div
              key={course.id}
              className="animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CourseCard
                course={course}
                onGoToCourse={handleGoToCourse}
                showProgress={true}
                progress={Math.floor(Math.random() * 80 + 10)} // Replace with actual progress
                variant={viewMode === "list" ? "compact" : "default"}
              />
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fade-in-up {
          animation: fade-in-up 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
};

export default Courses;

// "use client";
// import { useState, useMemo } from "react";
// import { useRouter } from "next/navigation";
// import Toolbar from "@/components/Toolbar";
// import CourseCard from "@/components/CourseCard";
// import Header from "@/components/Header";
// import Loading from "@/components/Loading";
// import { useAuth } from "@/context/AuthContext";
// import { useUserEnrolledCourses } from "@/hooks/course";
// import { ICourse } from "@/types/course";
//
// const Courses = () => {
//   const router = useRouter();
//   const { user, loading: authLoading } = useAuth();
//   const [searchTerm, setSearchTerm] = useState("");
//   const [selectedCategory, setSelectedCategory] = useState("all");
//   
//   const {
//     data: courses,
//     isLoading: coursesLoading,
//     isError,
//     error,
//   } = useUserEnrolledCourses(user?.uid);
//
//   const filteredCourses = useMemo(() => {
//     if (!courses) return [];
//     return courses.filter((course) => {
//       const matchesSearch = course.title
//         .toLowerCase()
//         .includes(searchTerm.toLowerCase());
//       const matchesCategory =
//         selectedCategory === "all" || course.category === selectedCategory;
//       return matchesSearch && matchesCategory;
//     });
//   }, [courses, searchTerm, selectedCategory]);
//
//   const handleGoToCourse = (course: ICourse) => {
//     if (
//       course.chapters &&
//       course.chapters.length > 0 &&
//       course.chapters[0].sections.length > 0
//     ) {
//       const firstChapter = course.chapters[0].sections[0];
//       router.push(
//         `/student/courses/${course.id}/chapters/${firstChapter.id}`,
//         {
//           scroll: false,
//         }
//       );
//     } else {
//       router.push(`/user/courses/${course.id}`, {
//         scroll: false,
//       });
//     }
//   };
//
//   // Show loading while authentication is being checked or courses are loading
//   if (authLoading || coursesLoading) {
//     return <Loading />;
//   }
//
//   // Show authentication message if user is not logged in
//   if (!user) {
//     return (
//       <div className="flex items-center justify-center min-h-64">
//         <div className="text-center">
//           <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
//           <p className="text-gray-600">Please sign in to view your courses.</p>
//         </div>
//       </div>
//     );
//   }
//
//   // Show error message if there was an error fetching courses
//   if (isError) {
//     return (
//       <div className="flex items-center justify-center min-h-64">
//         <div className="text-center">
//           <h2 className="text-xl font-semibold mb-2 text-red-600">Error</h2>
//           <p className="text-gray-600">
//             {error || "Failed to load courses. Please try again."}
//           </p>
//           <button 
//             onClick={() => window.location.reload()} 
//             className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
//           >
//             Retry
//           </button>
//         </div>
//       </div>
//     );
//   }
//
//   // Show empty state if no courses are enrolled
//   if (!courses || courses.length === 0) {
//     return (
//       <div className="user-courses">
//         <Header title="My Courses" subtitle="View your enrolled courses" />
//         <div className="flex items-center justify-center min-h-64">
//           <div className="text-center">
//             <h2 className="text-xl font-semibold mb-2">No Courses Found</h2>
//             <p className="text-gray-600 mb-4">You are not enrolled in any courses yet.</p>
//             <button 
//               onClick={() => router.push('/courses')} 
//               className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
//             >
//               Browse Courses
//             </button>
//           </div>
//         </div>
//       </div>
//     );
//   }
//
//   // Show empty state for filtered results
//   if (filteredCourses.length === 0) {
//     return (
//       <div className="user-courses">
//         <Header title="My Courses" subtitle="View your enrolled courses" />
//         <Toolbar
//           onSearch={setSearchTerm}
//           onCategoryChange={setSelectedCategory}
//         />
//         <div className="flex items-center justify-center min-h-64">
//           <div className="text-center">
//             <h2 className="text-xl font-semibold mb-2">No Courses Match Your Filters</h2>
//             <p className="text-gray-600 mb-4">
//               Try adjusting your search term or category filter.
//             </p>
//             <button 
//               onClick={() => {
//                 setSearchTerm("");
//                 setSelectedCategory("all");
//               }}
//               className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
//             >
//               Clear Filters
//             </button>
//           </div>
//         </div>
//       </div>
//     );
//   }
//
//   return (
//     <div className="user-courses">
//       <Header title="My Courses" subtitle="View your enrolled courses" />
//       <Toolbar
//         onSearch={setSearchTerm}
//         onCategoryChange={setSelectedCategory}
//       />
//       <div className="user-courses__grid">
//         {filteredCourses.map((course) => (
//           <CourseCard
//             key={course.id}
//             course={course}
//             onGoToCourse={handleGoToCourse}
//           />
//         ))}
//       </div>
//     </div>
//   );
// };
//
// export default Courses;
//
// "use client";
//
// import Toolbar from "@/components/Toolbar";
// import CourseCard from "@/components/CourseCard";
// // import { useGetUserEnrolledCoursesQuery } from "@/state/api";
// import { useRouter } from "next/navigation";
// import Header from "@/components/Header";
// import { useAuth } from "@/context/AuthContext";
// import { useState, useMemo } from "react";
// import Loading from "@/components/Loading";
// // import { getUserEnrolledCourses } from "@/actions/getUserEnrolledCourses";
// import { useUserEnrolledCourses } from "@/hooks/course";
// import { ICourse } from "@/types/course";
//
// const Courses = () => {
//   const router = useRouter();
//   const { user, loading } = useAuth();
//   const [searchTerm, setSearchTerm] = useState("");
//   const [selectedCategory, setSelectedCategory] = useState("all");
//
//   const {
//     data: courses,
//     isLoading,
//     isError,
//   } = useUserEnrolledCourses(user?.uid as string)
//
//   const filteredCourses = useMemo(() => {
//     if (!courses) return [];
//
//     return courses.filter((course) => {
//       const matchesSearch = course.title
//         .toLowerCase()
//         .includes(searchTerm.toLowerCase());
//       const matchesCategory =
//         selectedCategory === "all" || course.category === selectedCategory;
//       return matchesSearch && matchesCategory;
//     });
//   }, [courses, searchTerm, selectedCategory]);
//
//   const handleGoToCourse = (course: ICourse) => {
//     if (
//       course.sections &&
//       course.sections.length > 0 &&
//       course.sections[0].chapters.length > 0
//     ) {
//       const firstChapter = course.sections[0].chapters[0];
//       router.push(
//         `/student/courses/${course.id}/chapters/${firstChapter.chapterId}`,
//         {
//           scroll: false,
//         }
//       );
//     } else {
//       router.push(`/user/courses/${course.id}`, {
//         scroll: false,
//       });
//     }
//   };
//
//   if ( isLoading) return <Loading />;
//   if (!user) return <div>Please sign in to view your courses.</div>;
//   if (isError || !courses || courses.length === 0)
//     return <div>You are not enrolled in any courses yet.</div>;
//
//   return (
//     <div className="user-courses">
//       <Header title="My Courses" subtitle="View your enrolled courses" />
//       <Toolbar
//         onSearch={setSearchTerm}
//         onCategoryChange={setSelectedCategory}
//       />
//       <div className="user-courses__grid">
//         {filteredCourses.map((course) => (
//           <CourseCard
//             key={course.courseId}
//             course={course}
//             onGoToCourse={handleGoToCourse}
//           />
//         ))}
//       </div>
//     </div>
//   );
// };
//
// export default Courses;
