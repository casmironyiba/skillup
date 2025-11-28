import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, Trash2, Edit, MoreHorizontal, Search, Filter, Calendar, DollarSign, BookOpen, Users } from 'lucide-react';

const CoursesList = ({ courses }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('title');
  const [sortOrder, setSortOrder] = useState('asc');

  // Get unique categories for filter
  const categories = ['all', ...new Set(courses.map(course => course.category))];
console.log(courses)
  // Filter and sort courses
  const filteredCourses = courses
    .filter(course => {
      const matchesSearch = course.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          course?.category?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || course.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      if (sortBy === 'price') {
        aValue = parseFloat(aValue) || 0;
        bValue = parseFloat(bValue) || 0;
      }
      
      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg overflow-hidden">
      {/* Header Section */}
      <div className="p-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold mb-2">Course Management</h2>
            <p className="text-blue-100">Manage and organize your course catalog</p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <BookOpen className="w-4 h-4" />
            <span>{filteredCourses.length} courses</span>
          </div>
        </div>
      </div>

      {/* Controls Section */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="pl-10 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[150px]"
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All Categories' : category}
                </option>
              ))}
            </select>
          </div>

          {/* Add Course Button */}
          <Link href="/admin/courses/new">
            <button className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Add Course
            </button>
          </Link>
        </div>
      </div>

      {/* Table Section */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white">
                Course
              </th>
              <th 
                className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                onClick={() => handleSort('category')}
              >
                <div className="flex items-center gap-2">
                  Category
                  <div className="flex flex-col">
                    <div className={`w-0 h-0 border-l-2 border-r-2 border-b-2 border-transparent ${sortBy === 'category' && sortOrder === 'asc' ? 'border-b-blue-600' : 'border-b-gray-400'}`}></div>
                    <div className={`w-0 h-0 border-l-2 border-r-2 border-t-2 border-transparent ${sortBy === 'category' && sortOrder === 'desc' ? 'border-t-blue-600' : 'border-t-gray-400'}`}></div>
                  </div>
                </div>
              </th>
              <th 
                className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                onClick={() => handleSort('price')}
              >
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Price
                  <div className="flex flex-col">
                    <div className={`w-0 h-0 border-l-2 border-r-2 border-b-2 border-transparent ${sortBy === 'price' && sortOrder === 'asc' ? 'border-b-blue-600' : 'border-b-gray-400'}`}></div>
                    <div className={`w-0 h-0 border-l-2 border-r-2 border-t-2 border-transparent ${sortBy === 'price' && sortOrder === 'desc' ? 'border-t-blue-600' : 'border-t-gray-400'}`}></div>
                  </div>
                </div>
              </th>
              <th className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Created
                </div>
              </th>
              <th className="text-left py-4 px-6 font-semibold text-gray-900 dark:text-white">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Enrollments
                </div>
              </th>
              <th className="text-center py-4 px-6 font-semibold text-gray-900 dark:text-white">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredCourses.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-12">
                  <div className="flex flex-col items-center gap-3">
                    <BookOpen className="w-12 h-12 text-gray-400" />
                    <p className="text-gray-500 dark:text-gray-400">No courses found</p>
                    <p className="text-sm text-gray-400">Try adjusting your search or filter criteria</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredCourses.map((course) => (
                <tr 
                  key={course.id} 
                  className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-150"
                >
                  {/* Course Info */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-4">
                      <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0">
                        {course.imageURL ? (
                          <Image
                            src={course.imageURL}
                            alt={course.title}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                          {course.title}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {course.description || 'No description available'}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      {course.category}
                    </span>
                  </td>

                  {/* Price */}
                  <td className="py-4 px-6">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {course.price ? formatPrice(course.price) : 'Free'}
                    </span>
                  </td>

                  {/* Created Date */}
                  <td className="py-4 px-6 text-gray-500 dark:text-gray-400">
                    {course.createdAt ? formatDate(course.createdAt) : 'N/A'}
                  </td>

                  {/* Enrollments */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                        <Users className="w-4 h-4 text-green-600 dark:text-green-400" />
                      </div>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {course.enrollments || 0}
                      </span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                      <Link href={`/admin/courses/${course.id}`}>
                        <button className="p-2 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg transition-colors duration-200 group">
                          <Eye className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        </button>
                      </Link>
                      <Link href={`/admin/courses/${course.id}/edit`}>
                        <button className="p-2 text-green-600 hover:bg-green-100 dark:hover:bg-green-900 rounded-lg transition-colors duration-200 group">
                          <Edit className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        </button>
                      </Link>
                      <button 
                        onClick={() => {
                          if (window.confirm('Are you sure you want to delete this course?')) {
                            // Handle delete logic here
                            console.log('Delete course:', course.id);
                          }
                        }}
                        className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg transition-colors duration-200 group"
                      >
                        <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      </button>
                      <div className="relative group">
                        <button className="p-2 text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200">
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {/* Dropdown menu can be added here */}
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Stats */}
      {filteredCourses.length > 0 && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-gray-600 dark:text-gray-400">
            <div>
              Showing {filteredCourses.length} of {courses.length} courses
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span>Published</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <span>Draft</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span>Archived</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursesList;

