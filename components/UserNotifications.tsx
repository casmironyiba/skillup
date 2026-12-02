import type { LucideIcon } from 'lucide-react';
import { Bell, BookOpen, Clock, Mail, Smartphone } from 'lucide-react';
import { CustomFormField } from './CustomFormField';

const TOGGLES: { name: string; label: string; description: string; icon: LucideIcon }[] = [
  {
    name: 'courseNotifications',
    label: 'Course Notifications',
    description: 'Receive notifications about course updates, new assignments, and announcements from your classes',
    icon: BookOpen,
  },
  {
    name: 'emailAlerts',
    label: 'Email Notifications',
    description: 'Get important updates delivered to your email inbox',
    icon: Mail,
  },
  {
    name: 'smsAlerts',
    label: 'SMS Text Alerts',
    description: 'Receive urgent notifications via text message on your mobile device',
    icon: Smartphone,
  },
  {
    name: 'pushNotifications',
    label: 'Browser Push Notifications',
    description: "Get instant notifications in your web browser even when the tab isn't active",
    icon: Bell,
  },
  {
    name: 'weekendNotifications',
    label: 'Weekend Notifications',
    description: 'Continue receiving notifications during weekends and holidays',
    icon: Clock,
  },
];

const FREQUENCY_OPTIONS = [
  { value: 'immediate', label: 'Immediate - As they happen' },
  { value: 'hourly', label: 'Hourly - Every hour' },
  { value: 'daily', label: 'Daily - Once per day' },
  { value: 'weekly', label: 'Weekly - Weekly summary' },
];

// Must be rendered inside a react-hook-form <Form>/<FormProvider>
export default function UserNotifications() {
  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Notification Settings</h2>
        <p className="text-gray-600">
          Control how and when you receive notifications about your courses and activities.
        </p>
      </div>

      {TOGGLES.map((toggle) => (
        <CustomFormField key={toggle.name} type="switch" {...toggle} />
      ))}

      <CustomFormField
        name="notificationFrequency"
        label="Notification Frequency"
        type="select"
        description="Choose how often you want to receive bundled notifications"
        icon={Clock}
        options={FREQUENCY_OPTIONS}
      />
    </div>
  );
}

