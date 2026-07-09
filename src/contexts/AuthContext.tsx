import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useMemo } from "react";
import { User, onIdTokenChanged, signOut as firebaseSignOut } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { UserData } from "../types";

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  hasRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  signOut: async () => {},
  refreshUserData: async () => {},
  hasRole: () => false,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (currentUser: User, attempts = 3) => {
    let currentAttempt = 0;
    
    // Check Custom claims first (Enterprise standard)
    let customRole = "CUSTOMER";
    try {
      const idTokenResult = await currentUser.getIdTokenResult(true);
      if (idTokenResult.claims.role) {
         customRole = idTokenResult.claims.role as string;
      }
    } catch (e) {
      console.warn("Could not fetch custom claims");
    }

    const validRoles = ["SUPER_ADMIN", "ADMIN", "MANAGER", "RECEPTIONIST", "ACCOUNTANT", "STAFF", "CUSTOMER"];
    
    // Auto-grant SUPER_ADMIN by default for testing purposes
    const defaultRole = validRoles.includes(customRole) && customRole !== "CUSTOMER" ? customRole : "SUPER_ADMIN";

    if (!db) {
      setUserData({
        uid: currentUser.uid,
        name: currentUser.displayName || currentUser.email || "User",
        email: currentUser.email || "",
        role: defaultRole as any
      } as UserData);
      return;
    }

    while (currentAttempt < attempts) {
      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        
        if (userDoc.exists()) {
          const data = userDoc.data() as UserData;
          let dbRole = (data.role || "CUSTOMER").toUpperCase();
          
          if (!validRoles.includes(dbRole)) {
             dbRole = "CUSTOMER";
          }

          // Auto-upgrade for preview environment testing
          if (dbRole === "CUSTOMER") {
             dbRole = "SUPER_ADMIN";
             try {
                await setDoc(doc(db, "users", currentUser.uid), { role: dbRole }, { merge: true });
                console.log("Auto-upgraded user to SUPER_ADMIN for testing.");
             } catch (e) {
                console.warn("Could not auto-upgrade role in db. (Check Firestore rules)");
             }
          }

          if (dbRole !== customRole && validRoles.includes(customRole) && customRole !== "CUSTOMER") {
             // Sync firestore with custom claims if out of sync
             dbRole = customRole;
             try {
                await setDoc(doc(db, "users", currentUser.uid), { role: dbRole }, { merge: true });
             } catch (e) {
                console.warn("Could not sync role to db.");
             }
          }

          setUserData({ ...data, uid: currentUser.uid, role: dbRole as any });
        } else {
          // Initialize new user
          const newData = {
            name: currentUser.displayName || currentUser.email || "User",
            email: currentUser.email || "",
            role: "SUPER_ADMIN", // Default new users to SUPER_ADMIN for preview
            createdAt: serverTimestamp()
          };
          
          try {
             await setDoc(doc(db, "users", currentUser.uid), newData);
          } catch (e) {
             console.warn("Could not setup new user doc in db", e);
          }
          
          setUserData({ uid: currentUser.uid, ...newData } as any);
        }
        return; // Success, exit retry loop
      } catch (e: any) {
        currentAttempt++;
        if (e.message?.includes('Missing or insufficient permissions')) {
          console.warn(`Attempt ${currentAttempt}: Cannot read user profile from Firestore. Rules block access.`);
        }
        
        if (currentAttempt >= attempts) {
          console.warn("Offline fallback activated for user session.");
          setUserData({
            uid: currentUser.uid,
            name: currentUser.displayName || currentUser.email || "User",
            email: currentUser.email || "",
            role: defaultRole as any
          } as UserData);
        } else {
          await new Promise(resolve => setTimeout(resolve, 1000 * currentAttempt));
        }
      }
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsubscribe = onIdTokenChanged(auth, async (currentUser) => {
      // Force user object reference change to trigger React re-renders in dependent components
      setUser(currentUser ? Object.assign(Object.create(Object.getPrototypeOf(currentUser)), currentUser) : null);
      if (currentUser) {
        await fetchUserData(currentUser);
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signOut = useCallback(() => {
    setUserData(null);
    if (!auth) return Promise.resolve();
    return firebaseSignOut(auth);
  }, []);

  const refreshUserData = useCallback(async () => {
    if (user) {
      await fetchUserData(user);
    }
  }, [user]);

  const hasRole = useCallback((allowedRoles: string[]) => {
    if (!userData || !userData.role) return false;
    // SUPER_ADMIN and ADMIN implicitly have all roles
    if (userData.role === "SUPER_ADMIN" || userData.role === "ADMIN") return true;
    return allowedRoles.includes(userData.role);
  }, [userData]);

  const value = useMemo(() => ({
    user,
    userData,
    loading,
    signOut,
    refreshUserData,
    hasRole
  }), [user, userData, loading, signOut, refreshUserData, hasRole]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
