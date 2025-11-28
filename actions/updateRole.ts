// In your updateRole function, add more specific error handling
// export const updateRole = async (userInput: UpdateRoleInput) => {
//   try {
//     const { email, role, isActive } = userInput;
//     
//     // Validate input
//     if (!email || !role || typeof isActive !== 'boolean') {
//       return {
//         success: false,
//         message: 'Invalid input parameters.',
//         status: 400,
//       };
//     }
//
//     // Validate role
//     const validRoles = ['admin', 'instructor', 'student'];
//     if (!validRoles.includes(role)) {
//       return {
//         success: false,
//         message: 'Invalid role specified.',
//         status: 400,
//       };
//     }
//
//     // ... rest of your code
//   } catch (error) {
//     console.error('Error updating role:', error);
//     return {
//       success: false,
//       message: error instanceof Error ? error.message : 'Unknown error occurred',
//       status: 500,
//     };
//   }
// };


import { db } from '@/lib/firebaseConfig';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';

export const updateRole = async (userInput: any) => {
  try {
    const { email, userType, isActive } = userInput;

    // Query Firestore for the user by email
    const usersCollectionRef = collection(db, 'users');
    const q = query(usersCollectionRef, where('email', '==', email));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return {
        success: false,
        message: 'User not found.',
        status: 404,
      };
    }

    // Assuming only one user document matches the email
    const userDoc = querySnapshot.docs[0];
    console.log(userDoc.id)
    // Update the user's role in Firestore
    await updateDoc(doc(db, 'users', userDoc.id), { publicMetadata: { userType }, isActive });

    return {
      success: true,
      message: 'Role updated successfully',
      status: 200,
    };
  } catch (error) {
    console.error('Error updating role:', error);
    return {
      success: false,
      message: 'Error updating role',
      status: 500,
      error,
    };
  }
};
