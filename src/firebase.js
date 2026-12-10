// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDdCwJNzdTS0nCIUGD2eY6erLG4u76TDTk",
  authDomain: "moviemania-5ca65.firebaseapp.com",
  projectId: "moviemania-5ca65",
  storageBucket: "moviemania-5ca65.firebasestorage.app",
  messagingSenderId: "822095627300",
  appId: "1:822095627300:web:3d4d0c17500028426884b1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;