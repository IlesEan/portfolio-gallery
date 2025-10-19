import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

// TODO: Replace with your Firebase project configuration
// Get these values from Firebase Console > Project Settings > General > Your apps
const firebaseConfig = {
  apiKey: "AIzaSyAVD7upNDkxR7qW-rB3TK6FJQt1FKKh730",
  authDomain: "portfolio-70921.firebaseapp.com",
  projectId: "portfolio-70921",
  storageBucket: "portfolio-70921.firebasestorage.app",
  messagingSenderId: "589109847835",
  appId: "1:589109847835:web:ea0d3312aeb429880c55be",
  measurementId: "G-SS49XBJHEC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);

export default app;
