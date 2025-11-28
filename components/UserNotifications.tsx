export default function UserNotifications() {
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
  )
}

