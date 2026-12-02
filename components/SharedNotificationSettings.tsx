// "use client";
//
// import {
//   NotificationSettingsFormData,
//   notificationSettingsSchema,
// } from "@/lib/schemas";
// import { zodResolver } from "@hookform/resolvers/zod";
// import  useUpdateUserMutation  from "@/hooks/useUpdateUserMutation";
// import { useAuth } from "@/context/AuthContext";
// import React from "react";
// import { useForm } from "react-hook-form";
// import Header from "./Header";
// import { Form } from "@/components/ui/form";
// import { CustomFormField } from "./CustomFormField";
// import { Button } from "@/components/ui/button";

const SharedNotificationSettings = ({
//   title = "Notification Settings",
//   subtitle = "Manage your notification settings",
}: ISharedNotificationSettingsProps) => {
//   const { user } = useAuth();
//   const {updateUser} = useUpdateUserMutation();
//
//   const currentSettings =
//     (user as { settings?: IUserSettings })?.settings || {};
//
//   const methods = useForm<NotificationSettingsFormData>({
//     resolver: zodResolver(notificationSettingsSchema),
//     defaultValues: {
//       courseNotifications: currentSettings.courseNotifications || false,
//       emailAlerts: currentSettings.emailAlerts || false,
//       smsAlerts: currentSettings.smsAlerts || false,
//       notificationFrequency: currentSettings.notificationFrequency || "daily",
//     },
//   });
//
//   const onSubmit = async (data: NotificationSettingsFormData) => {
//     const userId = user?.id;
//
//     if (!userId) return;
//     if (!user) return;
//
//     const updatedUser = {
//       userId: user.id,
//       publicMetadata: {
//         ...user,
//         settings: {
//           ...currentSettings,
//           ...data,
//         },
//       },
//     };
//
//     try {
//       await updateUser(userId,updatedUser);
//     } catch (error) {
//       console.error("Failed to update user settings: ", error);
//     }
//   };
//
//   if (!user) return <div>Please sign in to manage your settings.</div>;
//
//   return (
//     <div className="notification-settings">
//       <Header title={title} subtitle={subtitle} />
//       <Form {...methods}>
//         <form
//           onSubmit={methods.handleSubmit(onSubmit)}
//           className="notification-settings__form"
//         >
//           <div className="notification-settings__fields">
//             <CustomFormField
//               name="courseNotifications"
//               label="Course Notifications"
//               type="switch"
//             />
//             <CustomFormField
//               name="emailAlerts"
//               label="Email Alerts"
//               type="switch"
//             />
//             <CustomFormField
//               name="smsAlerts"
//               label="SMS Alerts"
//               type="switch"
//             />
//
//             <CustomFormField
//               name="notificationFrequency"
//               label="Notification Frequency"
//               type="select"
//               options={[
//                 { value: "immediate", label: "Immediate" },
//                 { value: "daily", label: "Daily" },
//                 { value: "weekly", label: "Weekly" },
//               ]}
//             />
//           </div>
//
//           <Button type="submit" className="notification-settings__submit">
//             Update Settings
//           </Button>
//         </form>
//       </Form>
//     </div>
  // );
};

export default SharedNotificationSettings;
