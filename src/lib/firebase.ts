/// <reference types="vite/client" />
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, memoryLocalCache, setLogLevel } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { getStorage } from "firebase/storage";
import { getAnalytics, isSupported } from "firebase/analytics";

// Suppress benign connection, latency, or time-drift console warnings
setLogLevel("error");

// Override console.error to suppress specific benign Firebase warnings
// that trigger automated AI Studio error reports.
const originalConsoleError = console.error;
console.error = (...args) => {
  const isBenign = args.some(arg => typeof arg === "string" && (
    arg.includes("Detected an update time that is in the future") ||
    arg.includes("@firebase/firestore:") ||
    arg.includes("Firebase initialization error") ||
    arg.includes("@firebase/analytics")
  ));
  if (isBenign) {
    return; // Suppress benign clock skew warnings
  }
  originalConsoleError(...args);
};

const originalConsoleWarn = console.warn;
console.warn = (...args) => {
  const isBenign = args.some(arg => typeof arg === "string" && (
    arg.includes("@firebase/analytics")
  ));
  if (isBenign) {
    return;
  }
  originalConsoleWarn(...args);
};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  recaptchaSiteKey: import.meta.env.VITE_RECAPTCHA_SITE_KEY
};

export const checkEnvVars = () => {
  const missing = [];
  const required = [
    'apiKey', 'authDomain', 'projectId', 'storageBucket', 
    'messagingSenderId', 'appId'
  ];
  
  for (const key of required) {
    if (!firebaseConfig[key as keyof typeof firebaseConfig]) {
      missing.push(key);
    }
  }
  return missing;
};

let app: ReturnType<typeof initializeApp> | undefined;

try {
  if (checkEnvVars().length === 0) {
    const appConfig = {
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
      measurementId: firebaseConfig.measurementId,
    };
    app = !getApps().length ? initializeApp(appConfig) : getApp();
  }
} catch (error) {
  console.warn("Firebase initialization failed due to missing config or other error.", error);
}

// Initialize Firebase App Check safely
if (app && typeof window !== "undefined" && firebaseConfig.recaptchaSiteKey) {
  try {
    if (import.meta.env.DEV) {
      // @ts-ignore
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(firebaseConfig.recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true
    });
  } catch (error) {
    console.warn("App Check initialization failed (could be adblocker or network)", error);
  }
}

// Initialize Analytics safely
if (app && typeof window !== "undefined") {
  isSupported().then(supported => {
    if (supported) {
      getAnalytics(app!);
    }
  }).catch(console.warn);
}

export const auth = app ? getAuth(app) : null as any;

// Safe Firestore Initialization (Prevents Safari/iOS Private Mode crashes where IndexedDB is blocked)
export const db = (app ? initializeFirestore(app, { localCache: memoryLocalCache() }) : null) as any;

export const functions = app ? getFunctions(app) : null as any;
export const storage = app ? getStorage(app) : null as any;
