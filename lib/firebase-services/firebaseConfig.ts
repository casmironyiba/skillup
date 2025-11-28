import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDNpwDqzNSsNythIq3qIoz2grCUaHxol_8",
  authDomain: "techlinage.firebaseapp.com",
  projectId: "techlinage",
  storageBucket: "techlinage.appspot.com",
  messagingSenderId: "797600807947",
  appId: "1:797600807947:web:1ebb1ad0ec246144419b0e",
  measurementId: "G-PNQ6VYK56K"
};

// Only initialize once
const firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);
export const storage = getStorage(firebaseApp);
export const provider = new GoogleAuthProvider();

