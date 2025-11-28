"use client";

import { useState } from "react";
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Play, 
  Clock, 
  Users, 
  Star, 
  BookOpen, 
  TrendingUp,
  ChevronRight,
  Heart,
  Share2
} from "lucide-react";
import Image from "next/image";
import { formatPrice } from "@/lib/utils";
import { ICourse } from "@/types/user";

interface ICourseCardProps {
  course: ICourse;
  onGoToCourse: (course: ICourse) => void;
  showProgress?: boolean;
  progress?: number;
  variant?: "default" | "compact" | "featured";
}

const CourseCard = ({ 
  course, 
  onGoToCourse, 
  showProgress = false, 
  progress = 0,
  variant = "default" 
}: ICourseCardProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  
  // Calculate course stats
  const totalLessons = course.chapters?.reduce((acc, chapter) => 
    acc + (chapter.sections?.length || 0), 0
  ) || 0;
  
  const estimatedDuration = `${Math.max(1, Math.ceil(totalLessons * 0.5))}h`;
  const enrollmentCount = Math.floor(Math.random() * 5000) + 100; // Mock data
  const rating = 4.5 + Math.random() * 0.5; // Mock rating

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Add share functionality
  };

  if (variant === "compact") {
    return (
      <Card 
        className="group cursor-pointer overflow-hidden border-0 bg-gradient-to-br from-white to-gray-50/50 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-500 hover:-translate-y-2"
        onClick={() => onGoToCourse(course)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="flex h-32">
          <div className="relative w-32 flex-shrink-0 overflow-hidden">
            <Image
              src={course.image || "/placeholder.png"}
              alt={course.title as string}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-110"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-black/20" />
          </div>
          
          <div className="flex-1 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between mb-2">
                <Badge 
                  variant="secondary" 
                  className="text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200"
                >
                  {course.category}
                </Badge>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-red-50"
                    onClick={handleLike}
                  >
                    <Heart className={`h-3 w-3 ${isLiked ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
                  </Button>
                </div>
              </div>
              
              <CardTitle className="text-sm font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-blue-600 transition-colors">
                {course.title}
              </CardTitle>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Avatar className="w-5 h-5">
                  <AvatarImage alt={course.instructorName} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                    {course?.instructorName}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs text-gray-600">{course.instructorName}</span>
              </div>
              
              <div className="text-right">
                <div className="text-sm font-bold text-gray-900">{formatPrice(course.price)}</div>
                {showProgress && (
                  <Progress value={progress} className="w-16 h-1 mt-1" />
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  if (variant === "featured") {
    return (
      <Card 
        className="group cursor-pointer overflow-hidden border-0 bg-gradient-to-br from-blue-50 via-white to-purple-50 hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-700 hover:-translate-y-3 relative"
        onClick={() => onGoToCourse(course)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Trending Badge */}
        <div className="absolute top-4 left-4 z-10">
          <Badge className="bg-gradient-to-r from-orange-500 to-pink-500 text-white border-0 font-medium">
            <TrendingUp className="w-3 h-3 mr-1" />
            Trending
          </Badge>
        </div>

        {/* Action Buttons */}
        <div className="absolute top-4 right-4 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white"
            onClick={handleLike}
          >
            <Heart className={`h-4 w-4 ${isLiked ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white"
            onClick={handleShare}
          >
            <Share2 className="h-4 w-4 text-gray-600" />
          </Button>
        </div>

        <CardHeader className="p-0 relative h-64 overflow-hidden">
          <Image
            src={course.image || "/placeholder.png"}
            alt={course.title as string}
            fill
            className="object-cover transition-all duration-700 group-hover:scale-110"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          
          {/* Play Button Overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="w-16 h-16 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center transform scale-75 group-hover:scale-100 transition-transform duration-300">
              <Play className="w-6 h-6 text-blue-600 ml-1" fill="currentColor" />
            </div>
          </div>

          {/* Course Stats Overlay */}
          <div className="absolute bottom-4 left-4 right-4">
            <div className="flex items-center gap-4 text-white text-sm">
              <div className="flex items-center gap-1">
                <BookOpen className="w-4 h-4" />
                <span>{totalLessons} lessons</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{estimatedDuration}</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>{enrollmentCount.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs font-medium border-blue-200 text-blue-700">
                {course.category}
              </Badge>
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-medium text-gray-700">{rating.toFixed(1)}</span>
              </div>
            </div>
            
            <CardTitle className="text-xl font-bold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors leading-tight">
              {course.title}
            </CardTitle>
            
            <p className="text-gray-600 line-clamp-2 text-sm leading-relaxed">
              {course.description}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-3">
              <Avatar className="w-8 h-8">
                <AvatarImage alt={course.instructorName} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                  {course.instructorName}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium text-gray-900">{course.instructorName}</p>
                <p className="text-xs text-gray-500">Course Instructor</p>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-900">{formatPrice(course.price)}</div>
              {showProgress && (
                <div className="mt-2">
                  <Progress value={progress} className="w-20 h-2" />
                  <p className="text-xs text-gray-500 mt-1">{progress}% complete</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>

        <CardFooter className="p-6 pt-0">
          <Button 
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0 font-medium py-3 group"
            onClick={(e) => {
              e.stopPropagation();
              onGoToCourse(course);
            }}
          >
            <span>Continue Learning</span>
            <ChevronRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Default variant
  return (
    <Card 
      className="group cursor-pointer overflow-hidden border-0 bg-gradient-to-br from-white to-gray-50/30 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-500 hover:-translate-y-2 relative"
      onClick={() => onGoToCourse(course)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Action Buttons */}
      <div className="absolute top-4 right-4 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white shadow-lg"
          onClick={handleLike}
        >
          <Heart className={`h-4 w-4 ${isLiked ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white shadow-lg"
          onClick={handleShare}
        >
          <Share2 className="h-4 w-4 text-gray-600" />
        </Button>
      </div>

      <CardHeader className="p-0 relative h-48 overflow-hidden">
        <Image
          src={course.image || "/placeholder.png"}
          alt={course.title as string}
          fill
          className="object-cover transition-all duration-700 group-hover:scale-110"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Play Button Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-14 h-14 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center transform scale-75 group-hover:scale-100 transition-transform duration-300 shadow-xl">
            <Play className="w-5 h-5 text-blue-600 ml-0.5" fill="currentColor" />
          </div>
        </div>

        {/* Course Stats */}
        <div className="absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="flex items-center gap-3 text-white text-xs bg-black/20 backdrop-blur-sm rounded-lg px-3 py-1.5">
            <div className="flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              <span>{totalLessons}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{estimatedDuration}</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              <span>{enrollmentCount > 1000 ? `${Math.floor(enrollmentCount/1000)}k` : enrollmentCount}</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <Badge 
            variant="secondary" 
            className="text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
          >
            {course.category}
          </Badge>
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm font-medium text-gray-700">{rating.toFixed(1)}</span>
          </div>
        </div>
        
        <CardTitle className="text-lg font-bold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors leading-tight">
          {course.title}
        </CardTitle>
        
        <p className="text-gray-600 line-clamp-2 text-sm leading-relaxed">
          {course.description}
        </p>

        <div className="flex items-center gap-2 pt-1">
          <Avatar className="w-6 h-6">
            <AvatarImage alt={course.instructorName} />
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
              {course.instructorName}
            </AvatarFallback>
          </Avatar>
          <p className="text-sm text-gray-600 font-medium">{course.instructorName}</p>
        </div>
      </CardContent>

      <CardFooter className="p-5 pt-0 flex items-center justify-between">
        <div className="text-2xl font-bold text-gray-900">{formatPrice(course.price)}</div>
        
        {showProgress ? (
          <div className="flex flex-col items-end gap-1">
            <Progress value={progress} className="w-20 h-2" />
            <span className="text-xs text-gray-500">{progress}% complete</span>
          </div>
        ) : (
          <Button 
            variant="outline" 
            size="sm" 
            className="border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300 transition-all duration-200 group/btn"
            onClick={(e) => {
              e.stopPropagation();
              onGoToCourse(course);
            }}
          >
            <span>View Course</span>
            <ChevronRight className="w-4 h-4 ml-1 transition-transform group-hover/btn:translate-x-0.5" />
          </Button>
        )}
      </CardFooter>
    </Card>
  );
};

export default CourseCard;
