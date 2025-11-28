"use client";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bell,
  User,
  Shield,
  Palette,
  Globe,
  BookOpen,
  Mail,
  Smartphone,
  Clock,
  Eye,
  Settings,
  Save,
  Check,
  Moon,
  Sun,
  Monitor,
  ChevronRight,
  AlertCircle
} from "lucide-react";
import ModernUserProfile from "../profile/page";

// Mock schemas and types - replace with your actual imports
const notificationSettingsSchema = {
  // Your actual schema here
};

const TeacherSettings = () => {
  const [activeSection, setActiveSection] = useState("notifications");
  const [saveStatus, setSaveStatus] = useState(null);
  const [theme, setTheme] = useState("light");

  // Mock user and auth - replace with your actual hooks
  const user = {
    id: "123",
    publicMetadata: {
      settings: {
        courseNotifications: true,
        emailAlerts: false,
        smsAlerts: false,
        notificationFrequency: "daily",
        displayName: "Dr. Sarah Johnson",
        email: "sarah.johnson@school.edu",
        profileVisibility: "public",
        theme: "light",
        fontSize: "medium",
        language: "en"
      }
    }
  };

  const currentSettings = user?.publicMetadata?.settings || {};

  const methods = useForm({
    resolver: zodResolver(notificationSettingsSchema),
    defaultValues: {
      // Notification Settings
      courseNotifications: currentSettings.courseNotifications || false,
      emailAlerts: currentSettings.emailAlerts || false,
      smsAlerts: currentSettings.smsAlerts || false,
      notificationFrequency: currentSettings.notificationFrequency || "daily",
      pushNotifications: currentSettings.pushNotifications || true,
      weekendNotifications: currentSettings.weekendNotifications || false,

      // Profile Settings
      displayName: currentSettings.displayName || "",
      email: currentSettings.email || "",
      bio: currentSettings.bio || "",
      profileVisibility: currentSettings.profileVisibility || "public",

      // Privacy Settings
      showEmail: currentSettings.showEmail || false,
      showPhone: currentSettings.showPhone || false,
      dataCollection: currentSettings.dataCollection || true,
      analyticsOptIn: currentSettings.analyticsOptIn || false,

      // Appearance Settings
      theme: currentSettings.theme || "light",
      fontSize: currentSettings.fontSize || "medium",
      language: currentSettings.language || "en",
      compactMode: currentSettings.compactMode || false,

      // Teaching Preferences
      defaultGradingScale: currentSettings.defaultGradingScale || "percentage",
      autoSaveInterval: currentSettings.autoSaveInterval || 5,
      showStudentPhotos: currentSettings.showStudentPhotos || true,
      enableVoiceCommands: currentSettings.enableVoiceCommands || false
    }
  });

  const sections = [
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
      description: "Manage how and when you receive notifications"
    },
    {
      id: "profile",
      label: "Profile",
      icon: User,
      description: "Update your personal information and visibility"
    },
    {
      id: "privacy",
      label: "Privacy & Security",
      icon: Shield,
      description: "Control your privacy and data sharing preferences"
    },
    {
      id: "appearance",
      label: "Appearance",
      icon: Palette,
      description: "Customize the look and feel of your interface"
    },
    {
      id: "teaching",
      label: "Teaching Preferences",
      icon: BookOpen,
      description: "Set your teaching and grading preferences"
    },
    {
      id: "language",
      label: "Language & Region",
      icon: Globe,
      description: "Choose your language and regional settings"
    }
  ];

  const onSubmit = async (data) => {
    setSaveStatus("saving");

    try {
      // Mock API call - replace with your actual updateUser logic
      const updatedUser = {
        userId: user.id,
        publicMetadata: {
          ...user.publicMetadata,
          settings: {
            ...currentSettings,
            ...data,
          },
        },
      };

      // await updateUser(user.id, updatedUser);
      console.log("Settings updated:", updatedUser);

      setSaveStatus("success");
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (error) {
      console.error("Failed to update user settings: ", error);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = methods.getValues();
    onSubmit(data);
  };

  const CustomFormField = ({ name, label, type = "text", options = [], description, icon: Icon, ...props }) => {
    const { register, watch, setValue, formState: { errors } } = methods;
    const value = watch(name);
    const error = errors[name];

    return (
      <div className="bg-white rounded-xl p-6 border border-gray-100 hover:border-gray-200 transition-all duration-200 group">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              {Icon && <Icon className="w-5 h-5 text-gray-600 group-hover:text-gray-700" />}
              <label className="text-sm font-semibold text-gray-900">{label}</label>
            </div>

            {description && (
              <p className="text-sm text-gray-600 mb-4 leading-relaxed">{description}</p>
            )}

            {type === "switch" && (
              <div className="flex items-center">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    {...register(name)}
                    className="sr-only peer"
                  />
                  <div className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
                <span className="ml-3 text-sm text-gray-500">
                  {value ? "Enabled" : "Disabled"}
                </span>
              </div>
            )}

            {type === "select" && (
              <select
                {...register(name)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white text-gray-900"
                {...props}
              >
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}

            {type === "text" && (
              <input
                type="text"
                {...register(name)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                {...props}
              />
            )}

            {type === "email" && (
              <input
                type="email"
                {...register(name)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                {...props}
              />
            )}

            {type === "textarea" && (
              <textarea
                {...register(name)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none"
                {...props}
              />
            )}

            {type === "range" && (
              <div className="space-y-3">
                <input
                  type="range"
                  {...register(name)}
                  min="1"
                  max="30"
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${((value - 1) / 29) * 100}%, #E5E7EB ${((value - 1) / 29) * 100}%, #E5E7EB 100%)`
                  }}
                  {...props}
                />
                <div className="flex justify-between text-sm text-gray-600">
                  <span>1 min</span>
                  <span className="font-medium">{value} minutes</span>
                  <span>30 min</span>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-2 flex items-center gap-2 text-red-600">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm">{error.message}</span>
              </div>
            )}
          </div>

          {type === "switch" && (
            <div className="ml-4">
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-500" />
            </div>
          )}
        </div>
      </div>
    );
  };

  const ThemeSelector = () => {
    const themes = [
      { id: "light", label: "Light", icon: Sun, description: "Clean and bright" },
      { id: "dark", label: "Dark", icon: Moon, description: "Easy on the eyes" },
      { id: "auto", label: "Auto", icon: Monitor, description: "Matches system" }
    ];

    return (
      <div className="bg-white rounded-xl p-6 border border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <Palette className="w-5 h-5 text-gray-600" />
          <h3 className="text-sm font-semibold text-gray-900">Theme Preference</h3>
        </div>
        <p className="text-sm text-gray-600 mb-6">Choose how the interface appears to you</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {themes.map((themeOption) => (
            <button
              key={themeOption.id}
              type="button"
              onClick={() => {
                setTheme(themeOption.id);
                methods.setValue('theme', themeOption.id);
              }}
              className={`p-4 rounded-lg border-2 transition-all text-center ${theme === themeOption.id
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-gray-200 hover:border-gray-300 text-gray-700"
                }`}
            >
              <themeOption.icon className="w-8 h-8 mx-auto mb-2" />
              <div className="font-medium">{themeOption.label}</div>
              <div className="text-xs mt-1 opacity-75">{themeOption.description}</div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderSection = () => {
    switch (activeSection) {
      case "notifications":
        return (
          <div className="space-y-6">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Notification Settings</h2>
              <p className="text-gray-600">Control how and when you receive notifications about your courses and activities.</p>
            </div>

            <CustomFormField
              name="courseNotifications"
              label="Course Notifications"
              type="switch"
              description="Receive notifications about course updates, new assignments, and announcements from your classes"
              icon={BookOpen}
            />

            <CustomFormField
              name="emailAlerts"
              label="Email Notifications"
              type="switch"
              description="Get important updates delivered to your email inbox"
              icon={Mail}
            />

            <CustomFormField
              name="smsAlerts"
              label="SMS Text Alerts"
              type="switch"
              description="Receive urgent notifications via text message on your mobile device"
              icon={Smartphone}
            />

            <CustomFormField
              name="pushNotifications"
              label="Browser Push Notifications"
              type="switch"
              description="Get instant notifications in your web browser even when the tab isn't active"
              icon={Bell}
            />

            <CustomFormField
              name="weekendNotifications"
              label="Weekend Notifications"
              type="switch"
              description="Continue receiving notifications during weekends and holidays"
              icon={Clock}
            />

            <CustomFormField
              name="notificationFrequency"
              label="Notification Frequency"
              type="select"
              description="Choose how often you want to receive bundled notifications"
              icon={Clock}
              options={[
                { value: "immediate", label: "Immediate - As they happen" },
                { value: "hourly", label: "Hourly - Every hour" },
                { value: "daily", label: "Daily - Once per day" },
                { value: "weekly", label: "Weekly - Weekly summary" }
              ]}
            />
          </div>
        );

      case "profile":
        return <ModernUserProfile />

      case "privacy":
        return (
          <div className="space-y-6">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Privacy & Security</h2>
              <p className="text-gray-600">Control your privacy settings and manage how your data is used and shared.</p>
            </div>

            <CustomFormField
              name="showEmail"
              label="Show Email in Profile"
              type="switch"
              description="Allow students, parents, and colleagues to see your email address in your profile"
              icon={Mail}
            />

            <CustomFormField
              name="showPhone"
              label="Display Phone Number"
              type="switch"
              description="Make your phone number visible to students and parents for direct contact"
              icon={Smartphone}
            />

            <CustomFormField
              name="dataCollection"
              label="Usage Analytics"
              type="switch"
              description="Help improve the platform by sharing anonymous usage data and analytics"
              icon={Shield}
            />

            <CustomFormField
              name="analyticsOptIn"
              label="Performance Insights"
              type="switch"
              description="Allow collection of teaching performance data to provide personalized insights and recommendations"
              icon={Shield}
            />
          </div>
        );

      case "appearance":
        return (
          <div className="space-y-6">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Appearance Settings</h2>
              <p className="text-gray-600">Customize the visual appearance of your interface for the best experience.</p>
            </div>

            <ThemeSelector />

            <CustomFormField
              name="fontSize"
              label="Text Size"
              type="select"
              description="Adjust the size of text throughout the interface for better readability"
              icon={Settings}
              options={[
                { value: "small", label: "Small - Compact text" },
                { value: "medium", label: "Medium - Standard text" },
                { value: "large", label: "Large - Easier to read" }
              ]}
            />

            <CustomFormField
              name="compactMode"
              label="Compact Layout"
              type="switch"
              description="Reduce spacing and padding to show more content on your screen"
              icon={Monitor}
            />
          </div>
        );

      case "teaching":
        return (
          <div className="space-y-6">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Teaching Preferences</h2>
              <p className="text-gray-600">Configure your teaching tools and workflow preferences.</p>
            </div>

            <CustomFormField
              name="defaultGradingScale"
              label="Default Grading Scale"
              type="select"
              description="Your preferred grading system for new assignments and assessments"
              icon={BookOpen}
              options={[
                { value: "percentage", label: "Percentage (0-100%)" },
                { value: "letter", label: "Letter Grades (A, B, C, D, F)" },
                { value: "points", label: "Points Based System" },
                { value: "rubric", label: "Rubric-Based Assessment" }
              ]}
            />

            <CustomFormField
              name="autoSaveInterval"
              label="Auto-Save Frequency"
              type="range"
              description="How often your work is automatically saved while grading or creating content"
              icon={Save}
            />

            <CustomFormField
              name="showStudentPhotos"
              label="Show Student Photos"
              type="switch"
              description="Display student profile pictures in class rosters, gradebooks, and assignment views"
              icon={User}
            />

            <CustomFormField
              name="enableVoiceCommands"
              label="Voice Commands"
              type="switch"
              description="Enable voice-activated commands for faster navigation and grading workflows"
              icon={Settings}
            />
          </div>
        );

      case "language":
        return (
          <div className="space-y-6">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Language & Region</h2>
              <p className="text-gray-600">Set your language preferences and regional formatting options.</p>
            </div>

            <CustomFormField
              name="language"
              label="Interface Language"
              type="select"
              description="Choose the language for menus, buttons, and interface text"
              icon={Globe}
              options={[
                { value: "en", label: "English" },
                { value: "es", label: "Español (Spanish)" },
                { value: "fr", label: "Français (French)" },
                { value: "de", label: "Deutsch (German)" },
                { value: "zh", label: "中文 (Chinese)" },
                { value: "ja", label: "日本語 (Japanese)" },
                { value: "ko", label: "한국어 (Korean)" }
              ]}
            />
          </div>
        );

      default:
        return null;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Authentication Required</h2>
          <p className="text-gray-600">Please sign in to manage your settings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Settings className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Teacher Settings</h1>
          </div>
          <p className="text-lg text-gray-600">Customize your teaching experience and manage your preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sticky top-8">
              <nav className="space-y-2">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-start gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${activeSection === section.id
                      ? "bg-blue-50 text-blue-700 border border-blue-200 shadow-sm"
                      : "hover:bg-gray-50 text-gray-700 hover:text-gray-900"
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

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            <div className="space-y-8">
              {renderSection()}

              {/* Save Button Section */}
              <div className="bg-white rounded-xl p-6 border border-gray-100 sticky bottom-8 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">
                      Your changes will be saved across all your devices.
                    </p>
                    <p className="text-xs text-gray-500">
                      Last saved: Just now
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={saveStatus === "saving"}
                    className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all duration-200 ${saveStatus === "success"
                      ? "bg-green-600 text-white"
                      : saveStatus === "error"
                        ? "bg-red-600 text-white"
                        : saveStatus === "saving"
                          ? "bg-gray-400 text-white cursor-not-allowed"
                          : "bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md transform hover:scale-105"
                      }`}
                  >
                    {saveStatus === "saving" && (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    )}
                    {saveStatus === "success" && <Check className="w-4 h-4" />}
                    {saveStatus === "error" && <AlertCircle className="w-4 h-4" />}
                    {!saveStatus && <Save className="w-4 h-4" />}

                    {saveStatus === "saving" && "Saving..."}
                    {saveStatus === "success" && "Saved Successfully!"}
                    {saveStatus === "error" && "Save Failed"}
                    {!saveStatus && "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherSettings;

// import SharedNotificationSettings from "@/components/SharedNotificationSettings";
// import React from "react";
//
// const TeacherSettings = () => {
//   return (
//     <div className="w-3/5">
//       <SharedNotificationSettings
//         title="Teacher Settings"
//         subtitle="Manage your teacher notification settings"
//       />
//     </div>
//   );
// };
//
// export default TeacherSettings;
