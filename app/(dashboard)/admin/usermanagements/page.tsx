'use client'
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase-services/firebaseConfig";
import { getData } from "@/lib/firebase-services/users";
import { doc, updateDoc } from "firebase/firestore";
import Link from "next/link";
import { deleteUser } from "@/actions/user";
import { 
  Search, 
  ToggleLeft, 
  ToggleRight, 
  Trash2, 
  User, 
  UserCog, 
  UserPlus,
  ChevronDown,
  Filter,
  Download,
  Mail,
  Shield,
  GraduationCap,
  Users,
  X,
  Check
} from "lucide-react";
import { TooltipIcon } from "@/components/ui/tooltip";
import Image from 'next/image'
import { IUser } from "@/types/user";

export default function UserManagementPage() {
  const [users, setUsers] = useState<IUser[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("instructor");
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'role' | 'date'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    (async () => {
      try {
        const currentUsers = await getData('users') as IUser[];
        setUsers(currentUsers);
      } catch (error) {
        console.error('Error fetching users:', error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const activateToggle = async (id: string, isActive: boolean) => {
    await updateDoc(doc(db, "users", id), { isActive: !isActive });
    setUsers((prev) =>
      prev?.map((u) => (u.uid === id ? { ...u, isActive: !isActive } : u))
    );
  };

  const promote = async (id: string, newUserType: "instructor" | "admin" | "student") => {
    await updateDoc(doc(db, "users", id), { 'publicMetadata.userType': newUserType });
    setUsers((prev) =>
      prev?.map((u) => (u.uid === id ? { ...u, publicMetadata: { ...u.publicMetadata, userType: newUserType } } : u))
    );
  };

  const handleConfirm = async () => {
    if (selectedId) {
      await promote(selectedId, selectedRole as "instructor" | "admin" | "student");
      setIsOpen(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      await deleteUser(id);
      setUsers((prev) => prev?.filter((u) => u.uid !== id));
    }
  };

  const filtered = users
    ?.filter((u: IUser) => {
      const matchesSearch = 
        u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.publicMetadata?.userType?.toLowerCase().includes(search.toLowerCase());
      
      const matchesRole = roleFilter === 'all' || u.publicMetadata?.userType === roleFilter;
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'active' && u.isActive) || 
        (statusFilter === 'inactive' && !u.isActive);
      
      return matchesSearch && matchesRole && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = (a.displayName || '').localeCompare(b.displayName || '');
          break;
        case 'email':
          comparison = (a.email || '').localeCompare(b.email || '');
          break;
        case 'role':
          comparison = (a.publicMetadata?.userType || '').localeCompare(b.publicMetadata?.userType || '');
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const stats = {
    total: users?.length || 0,
    active: users?.filter(u => u.isActive)?.length || 0,
    admins: users?.filter(u => u.publicMetadata?.userType === 'admin')?.length || 0,
    instructors: users?.filter(u => u.publicMetadata?.userType === 'instructor')?.length || 0,
    students: users?.filter(u => u.publicMetadata?.userType === 'student')?.length || 0,
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Shield className="w-4 h-4" />;
      case 'instructor': return <GraduationCap className="w-4 h-4" />;
      case 'student': return <User className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'instructor': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'student': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 tracking-tight">User Management</h1>
              <p className="text-sm text-gray-500 mt-1">Manage and monitor all system users</p>
            </div>
            <Link 
              href='/admin/adduser' 
              className="group flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              <UserPlus className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              Add User
            </Link>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Total Users</p>
              </div>
              <p className="text-2xl font-bold text-blue-900">{stats.total}</p>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
              <div className="flex items-center gap-2 mb-1">
                <Check className="w-4 h-4 text-green-600" />
                <p className="text-xs font-medium text-green-600 uppercase tracking-wide">Active</p>
              </div>
              <p className="text-2xl font-bold text-green-900">{stats.active}</p>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
              <div className="flex items-center gap-2 mb-1">
                <Shield className="w-4 h-4 text-purple-600" />
                <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">Admins</p>
              </div>
              <p className="text-2xl font-bold text-purple-900">{stats.admins}</p>
            </div>
            
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
              <div className="flex items-center gap-2 mb-1">
                <GraduationCap className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Instructors</p>
              </div>
              <p className="text-2xl font-bold text-blue-900">{stats.instructors}</p>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
              <div className="flex items-center gap-2 mb-1">
                <User className="w-4 h-4 text-green-600" />
                <p className="text-xs font-medium text-green-600 uppercase tracking-wide">Students</p>
              </div>
              <p className="text-2xl font-bold text-green-900">{stats.students}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  placeholder="Search by name, email, or role..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Role Filter */}
            <div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all cursor-pointer"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="instructor">Instructor</option>
                <option value="student">Student</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : filtered?.length === 0 ? (
            <div className="text-center py-16">
              <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No users found</p>
              <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filtered?.map((user) => (
                    <tr 
                      key={user.uid} 
                      className="hover:bg-gray-50 transition-colors group"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="relative w-10 h-10 flex-shrink-0">
                            {user.photoURL ? (
                              <Image 
                                fill 
                                src={user.photoURL} 
                                className="rounded-full object-cover ring-2 ring-gray-200" 
                                alt={user.username || 'User'} 
                              />
                            ) : (
                              <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center ring-2 ring-gray-200">
                                <User className="w-5 h-5 text-white" />
                              </div>
                            )}
                          </div>
                          <div>
                            <Link 
                              className="text-sm font-medium text-gray-900 hover:text-blue-600 transition-colors" 
                              href={`/admin/usermanagements/${user.uid}`}
                            >
                              {user.username}
                            </Link>
                            <p className="text-xs text-gray-500 mt-0.5">ID: {user.uid?.slice(0, 8)}...</p>
                          </div>
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">{user.email}</span>
                        </div>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getRoleBadgeColor(user.publicMetadata?.userType)}`}>
                          {getRoleIcon(user.publicMetadata?.userType)}
                          {user.publicMetadata?.userType}
                        </span>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                          user.isActive 
                            ? 'bg-green-100 text-green-800 border border-green-200' 
                            : 'bg-gray-100 text-gray-600 border border-gray-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          <TooltipIcon label={user.isActive ? "Deactivate" : "Activate"}>
                            <button
                              onClick={() => activateToggle(user.uid as string, user.isActive as boolean)}
                              className={`p-2 rounded-lg transition-all hover:scale-110 ${
                                user.isActive 
                                  ? 'text-green-600 hover:bg-green-50' 
                                  : 'text-gray-400 hover:bg-gray-50'
                              }`}
                            >
                              {user.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                            </button>
                          </TooltipIcon>

                          <TooltipIcon label="Change Role">
                            <button
                              onClick={() => {
                                setSelectedId(user.uid as string);
                                setSelectedRole(user.publicMetadata?.userType || "instructor");
                                setIsOpen(true);
                              }}
                              className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-all hover:scale-110"
                            >
                              <UserCog className="w-5 h-5" />
                            </button>
                          </TooltipIcon>

                          <TooltipIcon label="Delete">
                            <button
                              onClick={() => handleDelete(user.uid as string)}
                              className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-all hover:scale-110"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </TooltipIcon>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Results count */}
        {!isLoading && filtered?.length > 0 && (
          <div className="mt-4 text-sm text-gray-500 text-center">
            Showing {filtered.length} of {users?.length} users
          </div>
        )}
      </div>

      {/* Role Change Modal */}
      {isOpen && (
        <div className=" fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-dark rounded-2xl shadow-2xl w-full max-w-md transform transition-all animate-scaleIn">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white-900">Change User Role</h2>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <p className="text-sm text-white-500 mt-1">Select a new role for this user</p>
            </div>
            
            <div className="p-6">
              <div className="space-y-3 bg-red-500">
                {['admin', 'instructor', 'student'].map((role) => (
                  <label 
                    key={role}
                    className={`text-white-500 flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                      selectedRole === role 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={role}
                      checked={selectedRole === role}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="w-4 h-4 text-white-500 focus:ring-blue-500"
                    />
                    <div className="flex items-center gap-2 flex-1">
                      {getRoleIcon(role)}
                      <span className="font-medium text-gray-900 capitalize">{role}</span>
                    </div>
                    {selectedRole === role && (
                      <Check className="w-5 h-5 text-blue-600" />
                    )}
                  </label>
                ))}
              </div>
            </div>

            <div className="p-6 bg-gray-50 rounded-b-2xl flex gap-3">
              <button 
                onClick={() => setIsOpen(false)} 
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleConfirm} 
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg"
              >
                Confirm Change
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scaleIn {
          from { 
            opacity: 0;
            transform: scale(0.95);
          }
          to { 
            opacity: 1;
            transform: scale(1);
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        
        .animate-scaleIn {
          animation: scaleIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
