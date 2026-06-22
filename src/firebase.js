import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDLhe_1pyp-z3HK8d3YH-_9jlIs6v6V_Io",
  authDomain: "project-mangement-7ff76.firebaseapp.com",
  projectId: "project-mangement-7ff76",
  storageBucket: "project-mangement-7ff76.firebasestorage.app",
  messagingSenderId: "243279742171",
  appId: "1:243279742171:web:e620168d49bfdafe0778fe",
  measurementId: "G-V9M933WGJ5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);
