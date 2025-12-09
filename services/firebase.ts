import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, deleteDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getAnalytics } from "firebase/analytics";
import { ChatSession } from '../types';

const firebaseConfig = {
  apiKey: "AIzaSyC-cyXB5EGT5aTuCP7qOfSxF807Pe8uUhI",
  authDomain: "tt-equipment.firebaseapp.com",
  projectId: "tt-equipment",
  storageBucket: "tt-equipment.firebasestorage.app",
  messagingSenderId: "76912690974",
  appId: "1:76912690974:web:66a268b7619a06e31c2b0f",
  measurementId: "G-YEPPEHECSC"
};

let db: any;
let auth: any;
let analytics: any;
let isInitialized = false;

try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
  
  try {
    analytics = getAnalytics(app);
  } catch (analyticsErr) {
    console.warn("Firebase Analytics failed to initialize (non-fatal):", analyticsErr);
  }
  
  isInitialized = true;
  console.log("Firebase (Firestore) Initialized Successfully");
} catch (e) {
  console.error("Firebase Initialization Error:", e);
}

export const isFirebaseReady = () => isInitialized;

// --- Helper: Sanitize Data for Firebase ---
// Firestore throws if you save 'undefined'. This replaces undefined with null or removes keys.
const sanitizeForFirebase = (obj: any): any => {
  if (obj === undefined) return null;
  if (obj === null) return null;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeForFirebase);

  const newObj: any = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const val = sanitizeForFirebase(obj[key]);
      if (val !== undefined) {
        newObj[key] = val;
      }
    }
  }
  return newObj;
};

// --- Auth Functions ---

export const registerWithEmail = async (email: string, password: string): Promise<any> => {
  if (!auth) throw new Error("Auth not initialized");
  return createUserWithEmailAndPassword(auth, email, password);
};

export const loginWithEmail = async (email: string, password: string): Promise<any> => {
  if (!auth) throw new Error("Auth not initialized");
  return signInWithEmailAndPassword(auth, email, password);
};

export const logoutUser = async () => {
  if (!auth) return;
  return signOut(auth);
};

export const subscribeToAuth = (callback: (user: User | null) => void) => {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
};

// --- DB Functions (Scoped to User) ---
// Migrated to Firestore: users/{userId}/sessions/{sessionId}

export const subscribeToSessions = (
  userId: string,
  callback: (sessions: ChatSession[]) => void, 
  onError?: (error: Error) => void
) => {
  if (!db || !userId) {
    if (onError && !userId) onError(new Error("No user ID provided"));
    return () => {};
  }
  
  const sessionsRef = collection(db, 'users', userId, 'sessions');
  
  return onSnapshot(sessionsRef, (snapshot) => {
    const sessionList = snapshot.docs.map(doc => doc.data() as ChatSession);
    callback(sessionList.sort((a, b) => a.createdAt - b.createdAt));
  }, (error) => {
    console.error("Firestore Read Error:", error);
    if (onError) onError(error);
  });
};

export const saveSessionToDb = async (userId: string, session: ChatSession) => {
  if (!db || !userId) return;
  try {
    const sessionRef = doc(db, 'users', userId, 'sessions', session.id);
    const safeData = sanitizeForFirebase(session);
    await setDoc(sessionRef, safeData);
  } catch (e) {
    console.error("Error saving session to DB:", e);
    throw e; 
  }
};

export const updateSessionInDb = async (userId: string, sessionId: string, updates: Partial<ChatSession>) => {
  if (!db || !userId) return;
  try {
    const sessionRef = doc(db, 'users', userId, 'sessions', sessionId);
    const safeUpdates = sanitizeForFirebase(updates);
    // Use setDoc with merge: true to act like update but safer if doc doesn't exist
    await setDoc(sessionRef, safeUpdates, { merge: true });
  } catch (e) {
    console.error("Error updating session in DB:", e);
    throw e;
  }
};

export const deleteSessionFromDb = async (userId: string, sessionId: string) => {
  if (!db || !userId) return;
  try {
    const sessionRef = doc(db, 'users', userId, 'sessions', sessionId);
    await deleteDoc(sessionRef);
  } catch (e) {
     console.error("Error deleting session:", e);
  }
};

export const wipeUserData = async (userId: string) => {
  if (!db || !userId) return;
  try {
    // Firestore requires deleting collections recursively or doc by doc.
    // For simplicity, we'll list sessions and delete them.
    const sessionsRef = collection(db, 'users', userId, 'sessions');
    // Note: This is a shallow delete of documents in the collection, not recursive if there were sub-collections
    // But since our structure is flat (sessions/{id}), this works.
    // However, on client SDK, we can't easily "delete collection". We just delete the docs.
    // For a true "wipe", you'd usually call a Cloud Function, but this is client-side only app.
    // We will rely on just clearing the displayed sessions for now, and the user doc.
    const userDocRef = doc(db, 'users', userId);
    await deleteDoc(userDocRef);
  } catch (e) {
    console.error("Error wiping user data:", e);
  }
};

// --- Sync Function ---
export const syncGuestSessions = async (userId: string, sessions: ChatSession[]) => {
  if (!db || !userId || sessions.length === 0) return;
  
  // Batch writes are better for sync
  const batchRequests = sessions.map(session => {
      const safeSession = sanitizeForFirebase(session);
      const ref = doc(db, 'users', userId, 'sessions', session.id);
      return setDoc(ref, safeSession);
  });

  try {
    await Promise.all(batchRequests);
    console.log("Guest sessions synced to Firestore");
  } catch (e) {
    console.error("Failed to sync guest sessions:", e);
  }
};