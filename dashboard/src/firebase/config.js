import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCG39-I7QoybS80mNt0ny-Ro_VcVpIGE_s",
  authDomain: "eco-vital-healthcare.firebaseapp.com",
  projectId: "eco-vital-healthcare",
  storageBucket: "eco-vital-healthcare.firebasestorage.app",
  messagingSenderId: "1060041748390",
  appId: "1:1060041748390:web:b01b5291782eeac13f6967",
  measurementId: "G-SG50Y2BZNF",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
export const analytics = getAnalytics(app);

export default app;
