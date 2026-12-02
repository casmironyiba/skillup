export type Audience = "students" | "instructors" | "all" | "individual";
export type Priority = "low" | "normal" | "high" | "urgent";

export const AUDIENCES: Audience[] = ["students", "instructors", "all", "individual"];
export const PRIORITIES: Priority[] = ["low", "normal", "high", "urgent"];

export const TITLE_MAX = 100;
export const MESSAGE_MAX = 1000;

export interface IAdminNotification {
  id: string;
  title: string;
  message: string;
  recipient: Audience;
  priority: Priority;
  sentBy: string;
  sentByName: string;
  createdAt: string; // ISO string from the API
  readCount: number;
  totalRecipients: number;
  status: "sent" | "draft";
  selectedUsers?: string[];
  userType?: "student" | "instructor";
}

export interface ISystemUser {
  id: string;
  name?: string;
  email: string;
  userType: "student" | "instructor";
}

export interface INotificationStats {
  totalSent: number;
  totalRecipients: number;
  readRate: number; // percentage, 0 to 100
}

export interface INotificationHistory {
  notifications: IAdminNotification[];
  total: number;
  pages: number;
  stats: INotificationStats;
}

export interface ISendNotificationInput {
  title: string;
  message: string;
  priority: Priority;
  audience: Audience;
  userType?: "student" | "instructor"; // individual only
  userIds?: string[]; // individual only
}
