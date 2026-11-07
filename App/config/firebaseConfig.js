// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";
import { initializeAuth, getReactNativePersistence, getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage'; // Import getStorage
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyDIiMrARoM7TCQaa3BuSvE7-t5f2Onnw7E",
  authDomain: "jupiter-hub-e3637.firebaseapp.com",
  databaseURL: "https://jupiter-hub-e3637-default-rtdb.firebaseio.com",
  projectId: "jupiter-hub-e3637",
  storageBucket: "jupiter-hub-e3637.firebasestorage.app",
  messagingSenderId: "245882393423",
  appId: "1:245882393423:web:6a43dffd63214080686b3a"
};

let app;
let auth;
let database;
let storage;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
  database = getDatabase(app);
  storage = getStorage(app); // Initialize Firebase Storage
} else {
  app = getApp();
  auth = getAuth(app);
  database = getDatabase(app);
  storage = getStorage(app); // Get storage if app is already initialized
}

export { app, auth, database, storage };