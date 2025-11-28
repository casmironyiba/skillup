import { auth, db } from '@/lib/firebase-services/firebaseConfig'
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  signOut,
} from 'firebase/auth'
import { userFormSchema } from '@/lib/schemas'
import bcrypt from 'bcryptjs'

export const signupUser = async (
  userInput: any,
  userType: 'admin' | 'student' | 'instructor'
) => {
  try {
    const parsed = userFormSchema.safeParse(userInput)
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.errors[0].message,
        status: 400,
      }
    }

    const { name, username, email, password } = parsed.data
    const usersCollectionRef = collection(db, 'users')

    // Check for existing email
    const emailQuery = query(usersCollectionRef, where('email', '==', email))
    const emailSnapshot = await getDocs(emailQuery)
    if (!emailSnapshot.empty) {
      return {
        success: false,
        message: 'Email already exists.',
        status: 409,
      }
    }

    // Check for existing username
    const usernameQuery = query(usersCollectionRef, where('username', '==', username))
    const usernameSnapshot = await getDocs(usernameQuery)
    if (!usernameSnapshot.empty) {
      return {
        success: false,
        message: 'Username already taken.',
        status: 409,
      }
    }

    const userCredentials = await createUserWithEmailAndPassword(auth, email, password)
    const user = userCredentials.user
    const hashedPassword = await bcrypt.hash(password, 10)

    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        name,
        username,
        email,
        password: hashedPassword,
        coursesEnrolled: [],
        courseProgress: null,
        lastLogin: '',
        subscriptions: null,
        publicMetadata: {
          userType,
        },
        privateMetadata: {},
        unsafeMetadata: {},
        photoURL: '',
        isActive: true,
        createdAt: serverTimestamp(),
      } as IUser)

      await sendEmailVerification(user)

      // ❗ Sign out immediately so the user doesn't get auto-logged in
      // await signOut(auth)

      return {
        success: true,
        message: 'Signup successful. Please check your email to verify your account.',
        status: 201,
        userId: user.uid,
        userType,
        hasSignedIn: false,
      }
    } catch (firestoreError) {
      console.error('Error storing user in Firestore:', firestoreError)
      await deleteUser(user)

      return {
        success: false,
        message: 'Failed to store user data. Please try again.',
        status: 500,
        error: firestoreError,
      }
    }
  } catch (authError: any) {
    console.error('Error during signup:', authError)
    let message = 'Error creating a user'
    if (authError.code === 'auth/email-already-in-use') {
      message = 'Email already in use'
    } else if (authError.code) {
      message = authError.message
    }
    return {
      success: false,
      message,
      status: 500,
      authError,
    }
  }
}

export const signupAdmin = (userInput: any) => signupUser(userInput, 'admin')
export const signupStudent = (userInput: any) => signupUser(userInput, 'student')
export const signupInstructor = (userInput: any) => signupUser(userInput, 'instructor')

