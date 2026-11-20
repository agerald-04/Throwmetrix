import { initializeApp, getApp, getApps } from "firebase/app";
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";

// Replace the placeholder values below with your Firebase project credentials.
// To find these:
// 1. Open the Firebase Console (https://console.firebase.google.com/)
// 2. Select your Firebase project
// 3. Go to Project Settings (gear icon) > General
// 4. Scroll down to "Your apps" and select your Web app (or click "</>" to register one)
// 5. Copy your firebaseConfig object here:
const firebaseConfig = {
  apiKey: "AIzaSyCAJPOCOh0lEEMMTwN6RyzK4fx_xlW6HWw",
  authDomain: "throwmetrix.firebaseapp.com",
  databaseURL: "https://throwmetrix-default-rtdb.firebaseio.com", // Optional (if using Realtime Database)
  projectId: "throwmetrix",
  storageBucket: "throwmetrix.firebasestorage.app",
  messagingSenderId: "144864864770",
  appId: "1:144864864770:web:6e3397de73c34662b7d51b",
};

let app;
let auth;
let database;
let firestore;
let storage;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
  });
  database = getDatabase(app);
  firestore = getFirestore(app);
  storage = getStorage(app);
} else {
  app = getApp();
  auth = getAuth(app);
  database = getDatabase(app);
  firestore = getFirestore(app);
  storage = getStorage(app);
}

export { app, auth, database, firestore, storage };
