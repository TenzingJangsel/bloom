import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Replace with your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyDsqX_TtN161hS2--egv4JDtduNc3LFbxY",
  authDomain: "cjpl-4e142.firebaseapp.com",
  projectId: "cjpl-4e142",
  storageBucket: "cjpl-4e142.firebasestorage.app",
  messagingSenderId: "677475680068",
  appId: "1:677475680068:web:e5611efcadb2580e6c2111",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
