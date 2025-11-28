'use client'
import React, {
  FC,
  startTransition,
  useEffect,
  useState,
  useTransition,
} from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { updateRole } from '@/actions/updateRole'
import ProfilePicture from '@/components/ProfilePicture'
import { getData } from '@/lib/utils'
import { Info, AlertCircle, CheckCircle2, XCircle, Clock, BookOpen, Trophy, Calendar } from 'lucide-react'


type Props = {
  id: any;
}

interface FormErrors {
  [key: string]: string;
}

// interface IUserType {
//   userType:'admin'|'instructor'|'student'
// }
const AdminUpdateUser: FC<Props> = ({ id }) => {
  const [currentUser, setCurrentUser] = useState<IUser | null>(null)
  const [userType, setUserType] = useState<any>('')
  const [message, setMessage] = useState<string>('')
  const [isPending, startTransition] = useTransition()
  const [errors, setErrors] = useState<FormErrors>({})
  const [isActive, setIsActive] = useState<boolean>(false)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false)

  // Required fields configuration
  const requiredFields = {
    name: 'Name is required',
    username: 'Username is required', 
    email: 'Email is required',
    role: 'Role selection is required'
  }

  const validateForm = () => {
    const newErrors: FormErrors = {}
    
    if (!currentUser?.name && !currentUser?.displayName) {
      newErrors.name = requiredFields.name
    }
    if (!currentUser?.username) {
      newErrors.username = requiredFields.username
    }
    if (!currentUser?.email) {
      newErrors.email = requiredFields.email
    }
    if (!userType) {
      newErrors.role = requiredFields.role
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Real-time isActive toggle handler
  const handleActiveToggle = async (newActiveState: boolean) => {
    setIsUpdatingStatus(true)
    setIsActive(newActiveState)
    
    try {
      // Update the local state immediately for real-time feedback
      setCurrentUser(prev => prev ? { ...prev, isActive: newActiveState } : null)
      
      // Here you would call your API to update the user status
      // const result = await updateUserStatus({ userId: currentUser?.uid, isActive: newActiveState })
      
      // Simulate API call for demonstration
      await new Promise(resolve => setTimeout(resolve, 500))
      
      setMessage(`User ${newActiveState ? 'activated' : 'deactivated'} successfully`)
      
      // Clear message after 3 seconds
      setTimeout(() => setMessage(''), 3000)
      
    } catch (error) {
      console.error('Error updating user status:', error)
      // Revert the state if API call fails
      setIsActive(!newActiveState)
      setCurrentUser(prev => prev ? { ...prev, isActive: !newActiveState } : null)
      setMessage('Error updating user status')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      setMessage('Please fill in all required fields')
      return
    }

    console.log('Updating role:', userType)
    
    startTransition(async () => {
      const result = await updateRole({ 
        email: currentUser?.email, 
        userType,
        isActive
      })
      setMessage(result?.message)
      
      // Clear message after 3 seconds
      setTimeout(() => setMessage(''), 3000)
    })
  }

  useEffect(() => {
    async function fetchUser() {
      const users: any = await getData('users');
      const user = users.find((user: IUser) => user.id === id)
      console.log(user)
      setCurrentUser(user)
      setIsActive(user?.isActive ?? false)
      setUserType(user?.publicMetadata?.userType || '')
    }
    fetchUser()
  }, [id])

  const StatusBadge = ({ status, type }: { status: boolean | undefined, type: 'active' | 'verified' | 'signed' }) => {
    const configs = {
      active: {
        true: { icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50', text: 'Active' },
        false: { icon: XCircle, color: 'text-red-600 bg-red-50', text: 'Inactive' }
      },
      verified: {
        true: { icon: CheckCircle2, color: 'text-blue-600 bg-blue-50', text: 'Verified' },
        false: { icon: Clock, color: 'text-amber-600 bg-amber-50', text: 'Pending' }
      },
      signed: {
        true: { icon: CheckCircle2, color: 'text-green-600 bg-green-50', text: 'Signed In' },
        false: { icon: XCircle, color: 'text-gray-600 bg-gray-50', text: 'Not Signed In' }
      }
    }
    
    const config = configs[type][status ? 'true' : 'false']
    const Icon = config.icon
    
    return (
      <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        <Icon size={16} />
        {config.text}
      </div>
    )
  }

  const InfoCard = ({ 
    icon: Icon, 
    title, 
    value, 
    color = "text-gray-600" 
  }: { 
    icon: any, 
    title: string, 
    value: string | number, 
    color?: string 
  }) => (
    <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg bg-gray-50 ${color}`}>
          <Icon size={20} />
        </div>
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="font-semibold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  )

  const FormField = ({ 
    label, 
    children, 
    required = false, 
    error, 
    hint,
    className = ""
  }: { 
    label: string; 
    children: React.ReactNode; 
    required?: boolean; 
    error?: string;
    hint?: string;
    className?: string;
  }) => (
    <div className={`bg-white rounded-lg p-4 border border-gray-200 shadow-sm ${className}`}>
      <div className='flex items-center gap-2 mb-3'>
        <Label className={`text-gray-900 font-medium ${required ? 'after:content-["*"] after:text-red-500 after:ml-1' : ''}`}>
          {label}
        </Label>
        {hint && (
          <div className='group relative'>
            <Info size={16} className='text-gray-400 cursor-help hover:text-blue-500 transition-colors' />
            <div className='absolute left-0 top-6 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap max-w-xs shadow-lg'>
              {hint}
            </div>
          </div>
        )}
      </div>
      {children}
      {error && (
        <div className='flex items-center gap-2 mt-2 p-2 bg-red-50 rounded-md'>
          <AlertCircle size={14} className='text-red-500' />
          <span className='text-red-600 text-sm'>{error}</span>
        </div>
      )}
    </div>
  )

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6'>
      <div className='max-w-6xl mx-auto'>
        {/* Header */}
        <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6'>
          <h1 className='text-2xl font-bold text-gray-900 flex items-center gap-3'>
            <div className='w-2 h-8 bg-blue-500 rounded-full'></div>
            User Management Dashboard
          </h1>
          <p className='text-gray-600 mt-2'>Update user roles and manage account status</p>
        </div>

        <div className='grid lg:grid-cols-3 gap-6'>
          {/* User Profile Section */}
          <div className='lg:col-span-1'>
            <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-6'>
              <div className='text-center mb-6'>
                <div className='w-24 h-24 mx-auto mb-4 relative'>
                  <ProfilePicture user={currentUser} setUser={setCurrentUser} />
                </div>
                <h2 className='text-xl font-bold text-gray-900'>
                  {currentUser?.name || currentUser?.displayName || 'Unknown User'}
                </h2>
                <p className='text-gray-600'>@{currentUser?.username || 'username'}</p>
              </div>

              {/* Status Badges */}
              <div className='space-y-3 mb-6'>
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-gray-600'>Account Status</span>
                  <StatusBadge status={isActive} type="active" />
                </div>
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-gray-600'>Email Status</span>
                  <StatusBadge status={currentUser?.verifyToken ? false : true} type="verified" />
                </div>
                <div className='flex items-center justify-between'>
                  <span className='text-sm text-gray-600'>Login Status</span>
                  <StatusBadge status={currentUser?.hasSignedIn} type="signed" />
                </div>
              </div>

              {/* Quick Stats */}
              <div className='grid grid-cols-2 gap-3'>
                <InfoCard
                  icon={BookOpen}
                  title="Enrolled"
                  value={currentUser?.coursesEnrolled?.length || 0}
                  color="text-blue-600"
                />
                <InfoCard
                  icon={Trophy}
                  title="Progress"
                  value={`${currentUser?.courseProgress || 0}%`}
                  color="text-green-600"
                />
              </div>
            </div>
          </div>

          {/* Form Section */}
          <div className='lg:col-span-2'>
            <form onSubmit={handleSubmit} className='space-y-6'>
              
              {/* Account Control */}
              <FormField 
                label="Account Control" 
                hint="Toggle to activate/deactivate user account. Inactive users cannot access the system."
                className="border-l-4 border-l-blue-500"
              >
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-4'>
                    <Switch
                      checked={isActive}
                      onCheckedChange={handleActiveToggle}
                      disabled={isUpdatingStatus}
                      className='data-[state=checked]:bg-emerald-500'
                    />
                    <div>
                      <span className={`font-medium ${isActive ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isActive ? 'Account Active' : 'Account Inactive'}
                      </span>
                      <p className='text-sm text-gray-600'>
                        {isActive ? 'User can access all features' : 'User access is restricted'}
                      </p>
                    </div>
                  </div>
                  {isUpdatingStatus && (
                    <div className='animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full'></div>
                  )}
                </div>
              </FormField>

              {/* Basic Information */}
              <div className='grid md:grid-cols-2 gap-6'>
                <FormField 
                  label="Full Name" 
                  required 
                  error={errors.name}
                  hint="User's display name in the system"
                >
                  <Input 
                    type='text' 
                    className={`border-gray-300 focus:border-blue-500 focus:ring-blue-500 ${errors.name ? 'border-red-500' : ''}`}
                    value={currentUser?.name || currentUser?.displayName || ''} 
                    readOnly
                  />
                </FormField>

                <FormField 
                  label="Username" 
                  required 
                  error={errors.username}
                  hint="Unique identifier for the user"
                >
                  <Input
                    type='text'
                    className={`border-gray-300 focus:border-blue-500 focus:ring-blue-500 ${errors.username ? 'border-red-500' : ''}`}
                    value={currentUser?.username || ''}
                    readOnly
                  />
                </FormField>
              </div>

              <FormField 
                label="Email Address" 
                required 
                error={errors.email}
                hint="Primary contact email for the user"
              >
                <Input 
                  type='email' 
                  className={`border-gray-300 focus:border-blue-500 focus:ring-blue-500 ${errors.email ? 'border-red-500' : ''}`}
                  value={currentUser?.email || ''} 
                  readOnly
                />
              </FormField>

              {/* Additional Information */}
              <div className='grid md:grid-cols-2 gap-6'>
                <FormField 
                  label="Last Login"
                  hint="When the user last accessed their account"
                >
                  <div className='flex items-center gap-3 p-3 bg-gray-50 rounded-md'>
                    <Calendar size={16} className='text-gray-500' />
                    <span className='text-gray-700'>{currentUser?.lastLogin || 'Never logged in'}</span>
                  </div>
                </FormField>

                <FormField 
                  label="User Type"
                  hint="Current user classification in the system"
                >
                  <div className='flex items-center gap-3 p-3 bg-gray-50 rounded-md'>
                    <div className={`w-3 h-3 rounded-full ${
                      currentUser?.publicMetadata?.userType === 'admin' ? 'bg-purple-500' :
                      currentUser?.publicMetadata?.userType === 'instructor' ? 'bg-blue-500' :
                      'bg-green-500'
                    }`}></div>
                    <span className='text-gray-700 capitalize'>
                      {currentUser?.publicMetadata?.userType || 'Student'}
                    </span>
                  </div>
                </FormField>
              </div>

              {/* Role Management */}
              <FormField 
                label="Role Assignment" 
                required 
                error={errors.role}
                hint="Select the user's role to determine their permissions and access level"
                className="border-l-4 border-l-amber-500"
              >
                <select
                  className={`w-full p-3 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-blue-500 transition-colors ${errors.role ? 'border-red-500' : ''}`}
                  value={userType}
                  onChange={(e) => {
                    setUserType(e.target.value)
                    if (errors.role) {
                      setErrors(prev => ({ ...prev, role: '' }))
                    }
                  }}
                >
                  <option value='' disabled>Choose a role...</option>
                  <option value='admin'>🔧 Admin - Full system access & management</option>
                  <option value='instructor'>👨‍🏫 Instructor - Course creation & management</option>
                  <option value='student'>🎓 Student - Learning access & progress tracking</option>
                </select>
              </FormField>

              {/* Action Buttons */}
              <div className='flex gap-4 pt-6'>
                <button 
                  type='submit' 
                  disabled={isPending} 
                  className='flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg transition-colors shadow-sm disabled:cursor-not-allowed'
                >
                  {isPending ? (
                    <div className='flex items-center justify-center gap-2'>
                      <div className='animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full'></div>
                      Updating Role...
                    </div>
                  ) : (
                    'Update User Role'
                  )}
                </button>
              </div>

              {/* Status Message */}
              {message && (
                <div className={`p-4 rounded-lg border ${
                  message.includes('success') || message.includes('activated') || message.includes('deactivated') 
                    ? 'bg-green-50 border-green-200 text-green-800' 
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}>
                  <div className='flex items-center gap-2'>
                    {message.includes('success') || message.includes('activated') || message.includes('deactivated') ? 
                      <CheckCircle2 size={16} /> : <AlertCircle size={16} />
                    }
                    <span className='font-medium'>{message}</span>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminUpdateUser
