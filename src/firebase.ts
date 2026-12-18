import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  Firestore,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfigData from '../firebase-applet-config.json';

const firebaseConfig = {
  apiKey: firebaseConfigData.apiKey,
  authDomain: firebaseConfigData.authDomain,
  projectId: firebaseConfigData.projectId,
  storageBucket: firebaseConfigData.storageBucket,
  messagingSenderId: firebaseConfigData.messagingSenderId,
  appId: firebaseConfigData.appId,
};

// Initialize Firebase App safely
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Determine Firestore database ID (omit or undefined for default database)
const dbId =
  firebaseConfigData.firestoreDatabaseId &&
  firebaseConfigData.firestoreDatabaseId !== '(default)'
    ? firebaseConfigData.firestoreDatabaseId
    : undefined;

// Initialize Firestore with robust long-polling WebChannel support for iframes & proxy environments
let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(
    app,
    {
      experimentalForceLongPolling: true,
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    dbId
  );
} catch {
  // If already initialized (e.g. during module reload), retrieve existing instance
  firestoreInstance = dbId ? getFirestore(app, dbId) : getFirestore(app);
}

export const db = firestoreInstance;

// Initialize Firebase Auth
export const auth = getAuth(app);

// Resilient connectivity check that operates smoothly in both online and offline modes
export async function testConnection(): Promise<boolean> {
  try {
    await getDoc(doc(db, 'issues', '__connection_check__'));
    return true;
  } catch (error) {
    // This read uses the authenticated issues rules and does not create data.
    if (error && typeof error === 'object' && 'code' in error && error.code === 'not-found') {
      return true;
    }
    return false;
  }
}
