import admin from 'firebase-admin'
import { readFileSync } from 'fs'
import path from 'path'

if (!admin.apps.length) {
  const serviceAccount = JSON.parse(
    readFileSync(path.resolve('./secrets/techlinage-firebase-adminsdk-yies1-b18c933889.json'), 'utf-8')
  );

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: 'https://techlinage-default-rtdb.firebaseio.com',
  });
}

export const adminAuth = admin.auth();
export const adminDB = admin.firestore();

// import admin from "firebase-admin";
// import serviceAccount from "@/techlinage-firebase-adminsdk-yies1-b18c933889.json";
//
// if (!admin.apps.length) {
//   admin.initializeApp({
//     credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
//     databaseURL: "https://your-project-id.firebaseio.com",
//   });
// }
//
// export const adminDB = admin.firestore()
// export const adminAuth = admin.auth()
// console.log(`from service --> ${adminDB}`)


// import admin, { ServiceAccount } from 'firebase-admin'
// import { getAuth } from 'firebase-admin/auth'
// import { getFirestore } from 'firebase-admin/firestore'
//
// // credential: admin.credential.cert(serviceAccount as ServiceAccount),
// if (!admin.apps.length) {
//   admin.initializeApp({
//     credential: admin.credential.cert({
//       type: process.env.FIREBASE_TYPE,
//       project_id: process.env.FIREBASE_PROJECT_ID,
//       private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
//       private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
//       client_email: process.env.FIREBASE_CLIENT_EMAIL,
//       client_id: process.env.FIREBASE_CLIENT_ID,
//       auth_uri: process.env.FIREBASE_AUTH_URI,
//       token_uri: process.env.FIREBASE_TOKEN_URI,
//       auth_provider_x509_cert_url:
//         process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URI,
//       client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL,
//       universe_domain: process.env.FIREBASE_UNIVERSE_DOMAIN,
//     } as ServiceAccount),
//     databaseURL: 'https://techlinage-default-rtdb.firebaseio.com',
//   })
// }
//
// export const adminDB = getFirestore()
// export const adminAuth = getAuth()

