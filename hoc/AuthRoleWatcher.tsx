'use client';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { toast } from "react-hot-toast";
import { onSnapshot, doc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase-services/firebaseConfig";
import {useEffect} from "react";

export default function AuthRoleWatcher({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let unsubscribeSnapshot:any;
    let initialRole = '';

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        unsubscribeSnapshot = onSnapshot(doc(db, "users",
          user.uid), (snapshot) => {

          if (snapshot.exists()) {
            const dbUser = snapshot.data();

            if (!initialRole) {
              // set initial role first
              initialRole = dbUser?.publicMetadata?.userType;
            } else if (dbUser?.publicMetadata?.userType !== initialRole) {
              toast.error("Your role has changed. Please sign in again.");
              signOut(auth);
              unsubscribeSnapshot?.();
            }
          }
        });
      }
    });

    return () => {
      unsubscribeAuth?.();
      unsubscribeSnapshot?.();
    };
  }, []);

  return <>{children}</>;
}
