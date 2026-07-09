import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../contexts/AuthContext";

const getSessionId = () => {
  let sessionId = sessionStorage.getItem("sessionId");
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem("sessionId", sessionId);
  }
  return sessionId;
};

const getDeviceType = () => {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent;
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) return "Tablet";
  if (/Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(ua)) return "Mobile";
  return "Desktop";
};

export const VisitorTracker = () => {
  const location = useLocation();
  const { user, userData } = useAuth();
  const entryTimeRef = useRef(Date.now());

  useEffect(() => {
    // If Firebase DB failed to initialize, prevent crashes
    if (!db) return;

    entryTimeRef.current = Date.now();
    
    const sessionId = getSessionId();
    let activeVisitorRef;
    try {
      activeVisitorRef = doc(db, "activeVisitors", sessionId);
    } catch (err) {
      console.warn('VisitorTracker: failed to get doc ref', err);
      return;
    }
    
    const updatePresence = async () => {
       try {
          await setDoc(activeVisitorRef, {
            sessionId,
            userId: user?.uid || null,
            userName: userData?.name || user?.displayName || user?.email || "Anonymous Visitor",
            page: location.pathname,
            device: getDeviceType(),
            country: userData?.country || "Unknown",
            lastActive: serverTimestamp(),
            entryTime: entryTimeRef.current
          }, { merge: true });
       } catch (e) {
          console.warn("Could not update visitor presence");
       }
    };

    updatePresence();
    
    const interval = setInterval(updatePresence, 30000);

    const handleUnload = () => {
       // Best effort, can't guarantee execution
       sessionStorage.removeItem("sessionId"); 
    };

    window.addEventListener("beforeunload", handleUnload);

    return () => {
       clearInterval(interval);
       window.removeEventListener("beforeunload", handleUnload);
    };
  }, [location.pathname, user?.uid, userData?.role, userData?.name]);

  return null;
};
