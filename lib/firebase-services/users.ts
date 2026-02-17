import { IAdminUser, IInstructorMetrics, IInstructorProfile, IInstructorUser, IStudentUser, ISubscription, IUserProgress } from "@/types/user";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { db } from "./firebaseConfig";
import { convertTimestamps } from "../utils";


// Union type for all user types
export type IUser = IStudentUser | IInstructorUser | IAdminUser;

// Type guard functions
export function isInstructor(user: any): user is IInstructorUser {
  return user?.publicMetadata?.userType === 'instructor';
}

export function isStudent(user: any): user is IStudentUser {
  return user?.publicMetadata?.userType === 'student';
}

export function isAdmin(user: any): user is IAdminUser {
  return user?.publicMetadata?.userType === 'admin';
}

// Safe casting functions with validation
export function asInstructor(user: any): IInstructorUser | null {
  return isInstructor(user) ? user : null;
}

export function asStudent(user: any): IStudentUser | null {
  return isStudent(user) ? user : null;
}

export function asAdmin(user: any): IAdminUser | null {
  return isAdmin(user) ? user : null;
}

// Utility functions for user type checking and data access
export function getUserType(user: any): 'instructor' | 'student' | 'admin' | 'unknown' {
  if (isInstructor(user)) return 'instructor';
  if (isStudent(user)) return 'student';
  if (isAdmin(user)) return 'admin';
  return 'unknown';
}

export function getUserDisplayName(user: any): string {
  return user?.displayName || user?.name || 'Unknown User';
}

export function getUserEmail(user: any): string {
  return user?.email || '';
}

export async function getUserByUid(uid: string): Promise<IUser | null> {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid))
    if (userDoc.exists()) {
      return userDoc.data() as IUser
    }
    return null
  } catch (error) {
    console.error('Error fetching user:', error)
    throw error
  }
}


export function isUserActive(user: any): boolean {
  return user?.isActive === true;
}

// Helper functions for accessing nested properties safely
export function getInstructorProfile(user: any): IInstructorProfile | null {
  const instructor = asInstructor(user);
  return instructor?.publicMetadata?.instructorProfile || null;
}

export function getInstructorMetrics(user: any): IInstructorMetrics | null {
  const instructor = asInstructor(user);
  return instructor?.privateMetadata?.instructorMetrics || null;
}

export function getStudentProgress(user: any): Record<string, IUserProgress> | null {
  const student = asStudent(user);
  return student?.courseProgress || null;
}

export function getUserSettings(user: any): IUserSettings | null {
  return user?.privateMetadata?.settings || null;
}

export function getPaymentMethods(user: any): IPaymentMethod[] | null {
  return user?.privateMetadata?.paymentMethods || null;
}

// Validation functions
export function hasRequiredFields(user: any): boolean {
  return !!(user?.uid && user?.email && user?.publicMetadata?.userType);
}

export function isEmailVerified(user: any): boolean {
  return user?.isEmailVerified === true;
}

export function isPhoneVerified(user: any): boolean {
  return user?.phoneVerified === true;
}

// Access control helpers
export function canAccessAdminFeatures(user: any): boolean {
  return isAdmin(user);
}

export function canAccessInstructorFeatures(user: any): boolean {
  return isInstructor(user);
}

export function canAccessStudentFeatures(user: any): boolean {
  return isStudent(user);
}

export function hasPermission(user: any, permission: string): boolean {
  const admin = asAdmin(user);
  return admin?.permissions?.includes(permission) || false;
}

export function getSecurityClearance(user: any): 'low' | 'medium' | 'high' | 'critical' | null {
  const admin = asAdmin(user);
  return admin?.privateMetadata?.securityClearance || null;
}

// Course-related helpers
export function getEnrolledCourses(user: any): string[] {
  const student = asStudent(user);
  return student?.coursesEnrolled || [];
}

export function getCreatedCourses(user: any): string[] {
  const instructor = asInstructor(user);
  return instructor?.coursesCreated || [];
}

export function getTeachingCourses(user: any): string[] {
  const instructor = asInstructor(user);
  return instructor?.coursesTeaching || [];
}

export function getFollowedInstructors(user: any): string[] {
  // This would need to be implemented based on your data structure
  // for now returning empty array
  return [];
}

export function getInstructorFollowers(user: any): string[] {
  const instructor = asInstructor(user);
  return instructor?.students || [];
}

// Subscription helpers
export function getActiveSubscriptions(user: any): ISubscription[] {
  const student = asStudent(user);
  const subscriptions = student?.subscriptions || [];
  return subscriptions.filter(sub => sub.status === 'active');
}

export function hasActiveSubscription(user: any): boolean {
  return getActiveSubscriptions(user).length > 0;
}

// Wishlist helpers
export function getWishlist(user: any): string[] {
  const student = asStudent(user);
  return student?.wishlist || [];
}

export function isInWishlist(user: any, courseId: string): boolean {
  return getWishlist(user).includes(courseId);
}

// Certificate helpers
export function getCertificates(user: any): string[] {
  const student = asStudent(user);
  return student?.certificates || [];
}

export function hasCertificate(user: any, certificateId: string): boolean {
  return getCertificates(user).includes(certificateId);
}

// Address helpers
export function getUserAddress(user: any): {
  country?: string;
  cityState?: string;
  postalCode?: string;
} {
  return {
    country: user?.publicMetadata?.country,
    cityState: user?.publicMetadata?.cityState,
    postalCode: user?.publicMetadata?.postalCode
  };
}


export async function getData<T = Record<string, any>>(collectionName: string): Promise<T[] | null> {
  try {
    const collectionRef = collection(db, collectionName);
    const snapshot = await getDocs(collectionRef);

    const data = snapshot.docs.map((doc) => {
      const rawData = doc.data();
      const plainData = convertTimestamps(rawData);
      return {
        id: doc.id,
        ...plainData,
      } as T;
    });

    return data;
  } catch (error) {
    console.error(`Error fetching data from collection "${collectionName}":`, error);
    return null;
  }
}


// Profile completeness helpers
// export function getProfileCompleteness(user: any): number {
//   if (!user) return 0;
//
//   let totalFields = 0;
//   let completedFields = 0;
//
//   // Basic fields
//   const basicFields = ['name', 'email', 'photoURL'];
//   totalFields += basicFields.length;
//   completedFields += basicFields.filter(field => !!user[field]).length;
//
//   // Metadata fields
//   if (user.publicMetadata) {
//     const metadataFields = ['country', 'cityState', 'phone'];
//     totalFields += metadataFields.length;
//     completedFields += metadataFields.filter(field => !!user.publicMetadata[field]).length;
//   }

//   // Type-specific fields
//   if (isInstructor(user)) {
//     const instructorFields = ['bio', 'specializations', 'experience'];
//     totalFields += instructorFields.length;
//     if (user.publicMetadata.bio) completedFields++;
//     if (user.publicMetadata.specializations?.length > 0) completedFields++;
//     if (user.publicMetadata.experience) completedFields++;
//   } else if (isStudent(user)) {
//     const studentFields = ['bio', 'interests', 'education'];
//     totalFields += studentFields.length;
//     if (user.publicMetadata.bio) completedFields++;
//     if (user.publicMetadata.interests?.length > 0) completedFields++;
//     if (user.publicMetadata.education) completedFields++;
//   }
//
//   return Math.round((completedFields / totalFields) * 100);
// }
//
