"use client"

import React, { useState, useEffect, useRef } from 'react'
import { isPasswordThesame, resetFormFields, keyDown } from '@/lib/utils'
import Linker from '@/components/ui/linker'
import { addUser } from '@/actions/user'
import { Button } from '@/components/ui/button'
import { Eye, EyeOff, UserPlus, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'

type MessageType = 'success' | 'error' | 'info' | ''

export default function AddUser() {
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: ''
  })

  // UI state
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<MessageType>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordStrength, setPasswordStrength] = useState(0)
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set())

  // Refs
  const messageRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const usernameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmPasswordRef = useRef<HTMLInputElement>(null)
  const roleRef = useRef<HTMLSelectElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Keyboard navigation
  const nameKeydown = keyDown(usernameRef)
  const usernameKeydown = keyDown(emailRef)
  const emailKeydown = keyDown(passwordRef)
  const passwordKeydown = keyDown(confirmPasswordRef)
  const confirmPasswordKeydown = keyDown(roleRef)
  const roleKeydown = keyDown(buttonRef)

  // Update form data
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setTouchedFields(prev => new Set(prev).add(field))
  }

  // Calculate password strength
  useEffect(() => {
    if (!formData.password) {
      setPasswordStrength(0)
      return
    }

    let strength = 0
    if (formData.password.length >= 8) strength += 25
    if (formData.password.length >= 12) strength += 15
    if (/[a-z]/.test(formData.password)) strength += 15
    if (/[A-Z]/.test(formData.password)) strength += 15
    if (/[0-9]/.test(formData.password)) strength += 15
    if (/[^a-zA-Z0-9]/.test(formData.password)) strength += 15

    setPasswordStrength(Math.min(strength, 100))
  }, [formData.password])

  // Validation helpers
  const getFieldError = (field: string): string => {
    if (!touchedFields.has(field)) return ''

    switch (field) {
      case 'name':
        return formData.name.length < 2 ? 'Name must be at least 2 characters' : ''
      case 'username':
        return formData.username.length < 3 ? 'Username must be at least 3 characters' : ''
      case 'email':
        return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) ? 'Invalid email address' : ''
      case 'password':
        return formData.password.length < 8 ? 'Password must be at least 8 characters' : ''
      case 'confirmPassword':
        return formData.password !== formData.confirmPassword ? 'Passwords do not match' : ''
      case 'userType':
        return !formData.userType ? 'Please select a role' : ''
      default:
        return ''
    }
  }

  const isFormValid = () => {
    return (
      formData.name.length >= 2 &&
      formData.username.length >= 3 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) &&
      formData.password.length >= 8 &&
      formData.password === formData.confirmPassword &&
      formData.userType
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Mark all fields as touched
    setTouchedFields(
      new Set(['name', 'username', 'email', 'password', 'confirmPassword', 'userType'])
    )

    if (!isFormValid()) {
      setMessage('Please fix the errors before submitting')
      setMessageType('error')
      return
    }

    setIsSubmitting(true)

    try {
      isPasswordThesame(formData.password, formData.confirmPassword, setMessage)

      const userInput = {
        name: formData.name,
        username: formData.username,
        email: formData.email,
        password: formData.password,
        userType: formData.userType
      }

      const response = await addUser(userInput)

      if (response.status === 409) {
        setMessage('User already exists. If this is you, ')
        setMessageType('error')
        setIsSubmitting(false)
        return
      }

      if (response.success) {
        setMessage('User created successfully! Redirecting...')
        setMessageType('success')

        // Reset form
        setTimeout(() => {
          setFormData({
            name: '',
            username: '',
            email: '',
            password: '',
            confirmPassword: '',
            userType: ''
          })
          setTouchedFields(new Set())
          setPasswordStrength(0)
          nameRef.current?.focus()
        }, 2000)
      }
    } catch (error: any) {
      console.error('Signup error:', error)
      setMessage(error.message || 'An unexpected error occurred. Please try again.')
      setMessageType('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  // Auto-dismiss success messages
  useEffect(() => {
    if (messageType === 'success') {
      const timer = setTimeout(() => {
        setMessage('')
        setMessageType('')
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [message, messageType])

  const getPasswordStrengthColor = () => {
    if (passwordStrength < 40) return 'bg-red-500'
    if (passwordStrength < 70) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  const getPasswordStrengthText = () => {
    if (passwordStrength < 40) return 'Weak'
    if (passwordStrength < 70) return 'Medium'
    return 'Strong'
  }

  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-500/10 mb-4">
            <UserPlus className="w-8 h-8 text-blue-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Create Account</h1>
          <p className="text-slate-400">Fill in the details to add a new user</p>
        </div>

        {/* Message Alert */}
        {message && (
          <div
            ref={messageRef}
            className={`mb-6 p-4 rounded-lg border animate-in slide-in-from-top duration-300 ${
              messageType === 'success'
                ? 'bg-green-500/10 border-green-500/20 text-green-400'
                : messageType === 'error'
                ? 'bg-red-500/10 border-red-500/20 text-red-400'
                : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
            }`}
          >
            <div className="flex items-start gap-3">
              {messageType === 'success' ? (
                <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {message}
                  {message.includes('already exists') && (
                    <Linker
                      href="/auth/signin"
                      className="ml-1 underline hover:text-white transition-colors"
                    >
                      Sign in
                    </Linker>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Form Card */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl shadow-2xl border border-slate-700/50 p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name Field */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-2">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                onKeyDown={nameKeydown}
                ref={nameRef}
                placeholder="John Doe"
                required
                className="w-full h-11 px-4 rounded-lg bg-slate-900/50 border border-slate-600/50 text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              />
              {getFieldError('name') && (
                <p className="mt-1 text-xs text-red-400">{getFieldError('name')}</p>
              )}
            </div>

            {/* Username Field */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-slate-300 mb-2">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                onKeyDown={usernameKeydown}
                ref={usernameRef}
                placeholder="johndoe"
                required
                className="w-full h-11 px-4 rounded-lg bg-slate-900/50 border border-slate-600/50 text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              />
              {getFieldError('username') && (
                <p className="mt-1 text-xs text-red-400">{getFieldError('username')}</p>
              )}
            </div>

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                onKeyDown={emailKeydown}
                ref={emailRef}
                placeholder="john@example.com"
                required
                className="w-full h-11 px-4 rounded-lg bg-slate-900/50 border border-slate-600/50 text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              />
              {getFieldError('email') && (
                <p className="mt-1 text-xs text-red-400">{getFieldError('email')}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  onKeyDown={passwordKeydown}
                  ref={passwordRef}
                  placeholder="••••••••"
                  required
                  className="w-full h-11 px-4 pr-12 rounded-lg bg-slate-900/50 border border-slate-600/50 text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {formData.password && (
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-400">Password strength</span>
                    <span className="text-xs text-slate-400">{getPasswordStrengthText()}</span>
                  </div>
                  <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${getPasswordStrengthColor()}`}
                      style={{ width: `${passwordStrength}%` }}
                    />
                  </div>
                </div>
              )}
              {getFieldError('password') && (
                <p className="mt-1 text-xs text-red-400">{getFieldError('password')}</p>
              )}
            </div>

            {/* Confirm Password Field */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-slate-300 mb-2"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  onKeyDown={confirmPasswordKeydown}
                  ref={confirmPasswordRef}
                  placeholder="••••••••"
                  required
                  className="w-full h-11 px-4 pr-12 rounded-lg bg-slate-900/50 border border-slate-600/50 text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {getFieldError('confirmPassword') && (
                <p className="mt-1 text-xs text-red-400">{getFieldError('confirmPassword')}</p>
              )}
            </div>

            {/* Role Selection */}
            <div>
              <label htmlFor="userType" className="block text-sm font-medium text-slate-300 mb-2">
                Role
              </label>
              <select
                id="userType"
                value={formData.userType}
                onChange={(e) => handleInputChange('userType', e.target.value)}
                onKeyDown={roleKeydown}
                ref={roleRef}
                required
                className="w-full h-11 px-4 rounded-lg bg-slate-900/50 border border-slate-600/50 text-white outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all cursor-pointer"
              >
                <option value="" disabled className="bg-slate-900">
                  Select a role
                </option>
                <option value="Admin" className="bg-slate-900">
                  Admin
                </option>
                <option value="Instructor" className="bg-slate-900">
                  Instructor
                </option>
                <option value="User" className="bg-slate-900">
                  User
                </option>
              </select>
              {getFieldError('userType') && (
                <p className="mt-1 text-xs text-red-400">{getFieldError('userType')}</p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting || !isFormValid()}
              ref={buttonRef}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  Create Account
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-sm text-slate-400">
            Already have an account?{' '}
            <Linker
              href="/auth/signin"
              className="text-blue-400 hover:text-blue-300 font-medium transition-colors"
            >
              Sign in here
            </Linker>
          </p>
        </div>
      </div>
    </div>
  )
}

