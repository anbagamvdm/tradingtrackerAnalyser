import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";

const  firebaseConfig = {
  apiKey: "AIzaSyAxoJ-Yka2lsCpI5_EsJIYsxyJeSag69Uk",
  authDomain: "trading-analyser-d6724.firebaseapp.com",
  projectId: "trading-analyser-d6724",
  storageBucket: "trading-analyser-d6724.firebasestorage.app",
  messagingSenderId: "579920563632",
  appId: "1:579920563632:web:845759557e2d09efb71a75",
  measurementId: "G-7V1NDPZRN6"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Analytics (only on client side)
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export default app;
