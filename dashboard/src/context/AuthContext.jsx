import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  onAuthStateChanged,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
} from "firebase/auth";
import { auth, googleProvider } from "../firebase/config";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);          // Firebase user object (enriched)
  const [isInitialized, setIsInitialized] = useState(false);

  // Listen to Firebase auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email.split("@")[0],
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL || null,
        });
      } else {
        setUser(null);
      }
      setIsInitialized(true);
    });
    return unsub;
  }, []);

  // Email + Password Sign In
  const loginWithEmail = useCallback(async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }, []);

  // Email + Password Register
  const registerWithEmail = useCallback(async (name, email, password) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    // Force refresh so displayName is reflected immediately
    setUser({
      uid: cred.user.uid,
      name,
      email: cred.user.email,
      photoURL: null,
    });
    return cred.user;
  }, []);

  // Google Sign In
  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  }, []);

  // Sign Out
  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
  }, []);

  // token kept for backward compat with Firestore calls
  const token = user ? user.uid : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isInitialized,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export default AuthContext;
