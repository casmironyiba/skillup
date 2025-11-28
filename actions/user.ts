'use server'
import { auth, db } from '@/lib/firebase-services/firebaseConfig';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from 'firebase/auth';
import { adminAuth, adminDB } from '@/lib/firebase-services/firebaseAdminConfig';
import { cookies } from "next/headers";
import { userFormSchema, userFormSchemaFromAdmin } from '@/lib/schemas';
import { IUser } from '@/types/user';


async function updateUser(userId: string, data: Partial<IUser>) {
  await updateDoc(doc(db, "users", userId), data);
  return { success: true };
}

async function getCurrentUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;

  if (!token) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return decoded.uid;
  } catch (error) {
    console.error('Token verification failed', error);
    return null;
  }
}

async function deleteUser(userID: string) {
  try {
    await adminAuth.deleteUser(userID);
    console.log(`Successfully deleted user: ${userID}`);

    // Delete from Firestore (users collection)
    await adminDB.collection("users").doc(userID).delete();
    console.log(`Successfully deleted user data from Firestore: ${userID}`);

    return { success: true, message: 'User deleted successfully' };
  } catch (error) {
    console.error('Error deleting user:', error);
    return { success: false, message: 'Failed to delete user' };
  }
}


const addUser = async (userInput: any) => {
  try {

    const parsed = userFormSchemaFromAdmin.safeParse(userInput);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.errors[0].message,
        status: 400,
      };
    }

    const { name, username, email, password, userType } = parsed.data;
    const selectedUserType = userType as 'admin' | 'student' | 'instructor'

    const usersCollectionRef = collection(db, 'users');
    const q = query(usersCollectionRef, where('email', '==', email));
    const querySnapshot = await getDocs(q);
    console.log(`User existence check: ${querySnapshot.empty}`);

    if (!querySnapshot.empty) {
      return {
        success: false,
        message: 'Email already exists.',
        status: 409
      };
    }
    const usernameQuery = query(usersCollectionRef, where('username', '==', username));
    const usernameSnapshot = await getDocs(usernameQuery);
    if (!usernameSnapshot.empty) {
      return {
        success: false,
        message: 'Username already taken.',
        status: 409,
      };
    }

    const userCredentials = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredentials.user;

    try {
      await setDoc(doc(collection(db, 'users'), user.uid), {
        name,
        username,
        email,
        password,
        coursesEnrolled: [],
        courseProgress: null,
        lastLogin: '',
        subscriptions: null,
        publicMetadata: {
          userType: selectedUserType
        },
        privateMetadata: {},
        unsafeMetadata: {},
        photoURL: '',
        isActive: true,
        createdAt: serverTimestamp(),

      } as IUser);

      await sendEmailVerification(user);
      console.log('Verification email sent.');

      // ✅ Generate token
      const token = await user.getIdToken();

      if (typeof token !== 'string') {
        return {
          success: false,
          message: 'Failed to generate authentication token.',
          status: 500,
        };
      }

      return {
        success: true,
        message: 'User created successfully',
        status: 201,
        userId: user.uid,
        token,
        emailVerified: user.emailVerified,
        userType,
      };
    } catch (firestoreError) {
      console.error('Error storing user in Firestore:', firestoreError);
      await deleteUser(user as any);

      return {
        success: false,
        message: 'Failed to store user data. Please try again.',
        status: 500,
        error: firestoreError,
      };
    }
  } catch (authError: any) {
    console.error('Error during signup:', authError);
    let message = 'Error creating a user';
    if (authError.code === 'auth/email-already-in-use') {
      message = 'Email already in use';
    } else if (authError.code) {
      message = authError.message;
    }
    return {
      success: false,
      message,
      status: 500,
      authError,
    };
  }
};


async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    return {
      user: null,
      isAuthenticated: false,
      emailVerified: false,
      userType: null,
      isActive: null,
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const userDoc = await adminDB.collection("users").doc(decoded.uid).get();

    if (!userDoc.exists) {
      console.warn(`User document not found for UID: ${decoded.uid}`);
      return {
        user: null,
        isAuthenticated: true, // Token is valid but user doesn't exist
        emailVerified: decoded.email_verified ?? false,
        userType: null,
        isActive: null,
      };
    }

    const userData = userDoc.data();

    return {
      user: {
        uid: decoded.uid,
        email: decoded.email,
        name: decoded.name,
        phone: decoded.publicMetadata?.phone,
        coursesEnrolled:decoded.coursesEnrolled,
        courseProgress:decoded.courseProgress
      },
      isAuthenticated: true,
      emailVerified: decoded.email_verified ?? false,
      userType: userData?.publicMetadata?.userType ?? null,
      isActive: decoded.isActive ?? false,
    };
  } catch (error) {
    console.error("Failed to verify token or fetch user data:", error);
    return {
      user: null,
      isAuthenticated: false,
      emailVerified: false,
      userType: null,
    };
  }
}


async function updateUserVerifiedStatus(uid: string) {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    isVerified: true,
  });
}


const getUserById = async (userId: string) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId))
    if (!userDoc.exists()) return null
    return userDoc.data()
  } catch (err) {
    console.error('getUserById error:', err)
    return null
  }
}

export { getUserById, addUser, deleteUser, updateUser, getCurrentUserId, getCurrentUser, updateUserVerifiedStatus }
