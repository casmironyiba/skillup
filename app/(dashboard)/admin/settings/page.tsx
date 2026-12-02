'use client'

import React, { useEffect, useState } from 'react'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Globe,
  Mail,
  Monitor,
  Moon,
  Palette,
  Save,
  Settings,
  Shield,
  Smartphone,
  Sun,
  User,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { DEFAULT_SETTINGS, settingsSchema, type SettingsValues } from '@/lib/validations/settings'
import ModernUserProfile from '../profile/page'

const API = '/api/settings'

type SaveStatus = 'saving' | 'success' | 'error' | null

interface Option {
  value: string
  label: string
}

interface FieldProps {
  name: keyof SettingsValues
  label: string
  type: 'switch' | 'select' | 'range'
  description?: string
  icon?: React.ElementType
  options?: Option[]
}

/* -------------------------------------------------------------------------- */
/*  Form pieces live outside the page component so they are not re-created    */
/*  on every render (which would remount inputs and break the range slider).  */
/* -------------------------------------------------------------------------- */

function Field({ name, label, type, description, icon: Icon, options = [] }: FieldProps) {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<SettingsValues>()
  const value = watch(name)
  const error = errors[name]
  const inputClass =
    'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white text-gray-900'

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-100 hover:border-gray-200 transition-all duration-200 group">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            {Icon && <Icon className="w-5 h-5 text-gray-600 group-hover:text-gray-700" />}
            <label className="text-sm font-semibold text-gray-900">{label}</label>
          </div>

          {description && <p className="text-sm text-gray-600 mb-4 leading-relaxed">{description}</p>}

          {type === 'switch' && (
            <div className="flex items-center">
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" {...register(name)} className="sr-only peer" aria-label={label} />
                <div className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
              </label>
              <span className="ml-3 text-sm text-gray-500">{value ? 'Enabled' : 'Disabled'}</span>
            </div>
          )}

          {type === 'select' && (
            <select {...register(name)} aria-label={label} className={inputClass}>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}

          {type === 'range' && (
            <div className="space-y-3">
              <input
                type="range"
                min={1}
                max={30}
                aria-label={label}
                {...register(name, { valueAsNumber: true })}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${((Number(value) - 1) / 29) * 100}%, #E5E7EB ${((Number(value) - 1) / 29) * 100}%, #E5E7EB 100%)`,
                }}
              />
              <div className="flex justify-between text-sm text-gray-600">
                <span>1 min</span>
                <span className="font-medium">{Number(value)} minutes</span>
                <span>30 min</span>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-2 flex items-center gap-2 text-red-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">{error.message as string}</span>
            </div>
          )}
        </div>

        {type === 'switch' && (
          <div className="ml-4">
            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-500" />
          </div>
        )}
      </div>
    </div>
  )
}

const THEMES = [
  { id: 'light', label: 'Light', icon: Sun, description: 'Clean and bright' },
  { id: 'dark', label: 'Dark', icon: Moon, description: 'Easy on the eyes' },
  { id: 'auto', label: 'Auto', icon: Monitor, description: 'Matches system' },
] as const

function ThemeSelector() {
  const { watch, setValue } = useFormContext<SettingsValues>()
  const theme = watch('theme')

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-100">
      <div className="flex items-center gap-3 mb-4">
        <Palette className="w-5 h-5 text-gray-600" />
        <h3 className="text-sm font-semibold text-gray-900">Theme Preference</h3>
      </div>
      <p className="text-sm text-gray-600 mb-6">Choose how the interface appears to you</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setValue('theme', t.id, { shouldDirty: true })}
            className={`p-4 rounded-lg border-2 transition-all text-center ${
              theme === t.id
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300 text-gray-700'
            }`}
          >
            <t.icon className="w-8 h-8 mx-auto mb-2" />
            <div className="font-medium">{t.label}</div>
            <div className="text-xs mt-1 opacity-75">{t.description}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

function SectionShell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{title}</h2>
        <p className="text-gray-600">{intro}</p>
      </div>
      {children}
    </div>
  )
}

const SECTIONS = [
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'Manage how and when you receive notifications' },
  { id: 'profile', label: 'Profile', icon: User, description: 'Update your personal information and visibility' },
  { id: 'privacy', label: 'Privacy & Security', icon: Shield, description: 'Control your privacy and data sharing preferences' },
  { id: 'appearance', label: 'Appearance', icon: Palette, description: 'Customize the look and feel of your interface' },
  { id: 'teaching', label: 'Teaching Preferences', icon: BookOpen, description: 'Set your teaching and grading preferences' },
  { id: 'language', label: 'Language & Region', icon: Globe, description: 'Choose your language and regional settings' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function SettingsPage() {
  const { user } = useAuth()

  const [activeSection, setActiveSection] = useState<SectionId>('notifications')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)

  const methods = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: DEFAULT_SETTINGS,
  })

  // Load the saved settings once the user is known
  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    const controller = new AbortController()
    ;(async () => {
      try {
        setLoading(true)
        setLoadError(null)
        const res = await fetch(API, { signal: controller.signal })
        const json = await res.json().catch(() => null)
        if (!res.ok) throw new Error(json?.error || 'Failed to load settings')
        const saved = settingsSchema.partial().safeParse(json?.settings ?? {})
        methods.reset({ ...DEFAULT_SETTINGS, ...(saved.success ? saved.data : {}) })
      } catch (e: any) {
        if (e?.name !== 'AbortError') setLoadError(e?.message || 'Failed to load settings')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [user, methods])

  const onSubmit = async (data: SettingsValues) => {
    setSaveStatus('saving')
    try {
      const res = await fetch(API, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) throw new Error(json?.error || 'Failed to save settings')
      methods.reset(data) // clears the dirty state
      setLastSaved(new Date())
      setSaveStatus('success')
    } catch (error) {
      console.error('Failed to update settings:', error)
      setSaveStatus('error')
    } finally {
      setTimeout(() => setSaveStatus(null), 3000)
    }
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'notifications':
        return (
          <SectionShell
            title="Notification Settings"
            intro="Control how and when you receive notifications about your courses and activities."
          >
            <Field name="courseNotifications" label="Course Notifications" type="switch" icon={BookOpen} description="Receive notifications about course updates, new assignments, and announcements from your classes" />
            <Field name="emailAlerts" label="Email Notifications" type="switch" icon={Mail} description="Get important updates delivered to your email inbox" />
            <Field name="smsAlerts" label="SMS Text Alerts" type="switch" icon={Smartphone} description="Receive urgent notifications via text message on your mobile device" />
            <Field name="pushNotifications" label="Browser Push Notifications" type="switch" icon={Bell} description="Get instant notifications in your web browser even when the tab isn't active" />
            <Field name="weekendNotifications" label="Weekend Notifications" type="switch" icon={Clock} description="Continue receiving notifications during weekends and holidays" />
            <Field
              name="notificationFrequency"
              label="Notification Frequency"
              type="select"
              icon={Clock}
              description="Choose how often you want to receive bundled notifications"
              options={[
                { value: 'immediate', label: 'Immediate - As they happen' },
                { value: 'hourly', label: 'Hourly - Every hour' },
                { value: 'daily', label: 'Daily - Once per day' },
                { value: 'weekly', label: 'Weekly - Weekly summary' },
              ]}
            />
          </SectionShell>
        )

      case 'profile':
        return <ModernUserProfile />

      case 'privacy':
        return (
          <SectionShell
            title="Privacy & Security"
            intro="Control your privacy settings and manage how your data is used and shared."
          >
            <Field name="showEmail" label="Show Email in Profile" type="switch" icon={Mail} description="Allow students, parents, and colleagues to see your email address in your profile" />
            <Field name="showPhone" label="Display Phone Number" type="switch" icon={Smartphone} description="Make your phone number visible to students and parents for direct contact" />
            <Field name="dataCollection" label="Usage Analytics" type="switch" icon={Shield} description="Help improve the platform by sharing anonymous usage data and analytics" />
            <Field name="analyticsOptIn" label="Performance Insights" type="switch" icon={Shield} description="Allow collection of teaching performance data to provide personalized insights and recommendations" />
          </SectionShell>
        )

      case 'appearance':
        return (
          <SectionShell
            title="Appearance Settings"
            intro="Customize the visual appearance of your interface for the best experience."
          >
            <ThemeSelector />
            <Field
              name="fontSize"
              label="Text Size"
              type="select"
              icon={Settings}
              description="Adjust the size of text throughout the interface for better readability"
              options={[
                { value: 'small', label: 'Small - Compact text' },
                { value: 'medium', label: 'Medium - Standard text' },
                { value: 'large', label: 'Large - Easier to read' },
              ]}
            />
            <Field name="compactMode" label="Compact Layout" type="switch" icon={Monitor} description="Reduce spacing and padding to show more content on your screen" />
          </SectionShell>
        )

      case 'teaching':
        return (
          <SectionShell title="Teaching Preferences" intro="Configure your teaching tools and workflow preferences.">
            <Field
              name="defaultGradingScale"
              label="Default Grading Scale"
              type="select"
              icon={BookOpen}
              description="Your preferred grading system for new assignments and assessments"
              options={[
                { value: 'percentage', label: 'Percentage (0-100%)' },
                { value: 'letter', label: 'Letter Grades (A, B, C, D, F)' },
                { value: 'points', label: 'Points Based System' },
                { value: 'rubric', label: 'Rubric-Based Assessment' },
              ]}
            />
            <Field name="autoSaveInterval" label="Auto-Save Frequency" type="range" icon={Save} description="How often your work is automatically saved while grading or creating content" />
            <Field name="showStudentPhotos" label="Show Student Photos" type="switch" icon={User} description="Display student profile pictures in class rosters, gradebooks, and assignment views" />
            <Field name="enableVoiceCommands" label="Voice Commands" type="switch" icon={Settings} description="Enable voice-activated commands for faster navigation and grading workflows" />
          </SectionShell>
        )

      case 'language':
        return (
          <SectionShell title="Language & Region" intro="Set your language preferences and regional formatting options.">
            <Field
              name="language"
              label="Interface Language"
              type="select"
              icon={Globe}
              description="Choose the language for menus, buttons, and interface text"
              options={[
                { value: 'en', label: 'English' },
                { value: 'es', label: 'Español (Spanish)' },
                { value: 'fr', label: 'Français (French)' },
                { value: 'de', label: 'Deutsch (German)' },
                { value: 'zh', label: '中文 (Chinese)' },
                { value: 'ja', label: '日本語 (Japanese)' },
                { value: 'ko', label: '한국어 (Korean)' },
              ]}
            />
          </SectionShell>
        )
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Authentication Required</h2>
          <p className="text-gray-600">Please sign in to manage your settings.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Couldn’t load your settings</h2>
          <p className="text-gray-600 text-sm">{loadError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  const showSaveBar = activeSection !== 'profile' // the profile section has its own save controls

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Settings className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          </div>
          <p className="text-lg text-gray-600">Customize your experience and manage your preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sticky top-8">
              <nav className="space-y-2">
                {SECTIONS.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-start gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${
                      activeSection === section.id
                        ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-sm'
                        : 'hover:bg-gray-50 text-gray-700 hover:text-gray-900'
                    }`}
                  >
                    <section.icon className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium">{section.label}</div>
                      <div className="text-xs mt-1 opacity-75">{section.description}</div>
                    </div>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            <FormProvider {...methods}>
              <div className="space-y-8">
                {renderSection()}

                {showSaveBar && (
                  <div className="bg-white rounded-xl p-6 border border-gray-100 sticky bottom-8 shadow-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Your changes are saved to your account.</p>
                        <p className="text-xs text-gray-500">
                          {methods.formState.isDirty
                            ? 'You have unsaved changes'
                            : lastSaved
                            ? `Last saved ${lastSaved.toLocaleTimeString()}`
                            : 'No changes yet'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={methods.handleSubmit(onSubmit)}
                        disabled={saveStatus === 'saving'}
                        className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                          saveStatus === 'success'
                            ? 'bg-green-600 text-white'
                            : saveStatus === 'error'
                            ? 'bg-red-600 text-white'
                            : saveStatus === 'saving'
                            ? 'bg-gray-400 text-white cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
                        }`}
                      >
                        {saveStatus === 'saving' && (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        )}
                        {saveStatus === 'success' && <Check className="w-4 h-4" />}
                        {saveStatus === 'error' && <AlertCircle className="w-4 h-4" />}
                        {!saveStatus && <Save className="w-4 h-4" />}

                        {saveStatus === 'saving' && 'Saving...'}
                        {saveStatus === 'success' && 'Saved Successfully!'}
                        {saveStatus === 'error' && 'Save Failed'}
                        {!saveStatus && 'Save Changes'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </FormProvider>
          </div>
        </div>
      </div>
    </div>
  )
}

