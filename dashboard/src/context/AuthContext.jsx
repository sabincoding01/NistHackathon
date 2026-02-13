import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize from localStorage on mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem("rs_token");
      const storedUser = localStorage.getItem("rs_user");

      if (storedToken) {
        setToken(storedToken);
      }

      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error("Error loading session:", e);
      localStorage.removeItem("rs_token");
      localStorage.removeItem("rs_user");
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // Listen for storage changes in other tabs
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === "rs_token") {
        if (e.newValue) {
          setToken(e.newValue);
        } else {
          setToken(null);
        }
      } else if (e.key === "rs_user") {
        if (e.newValue) {
          try {
            setUser(JSON.parse(e.newValue));
          } catch (err) {
            console.error("Error parsing user from storage:", err);
          }
        } else {
          setUser(null);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Persist token to localStorage
  useEffect(() => {
    if (isInitialized) {
      if (token) {
        localStorage.setItem("rs_token", token);
      } else {
        localStorage.removeItem("rs_token");
      }
    }
  }, [token, isInitialized]);

  // Persist user to localStorage
  useEffect(() => {
    if (isInitialized) {
      if (user) {
        localStorage.setItem("rs_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("rs_user");
      }
    }
  }, [user, isInitialized]);

  // Memoize login to prevent infinite loops
  const login = useCallback((userData, userToken) => {
    setUser(userData);
    setToken(userToken);
  }, []);

  // Memoize logout to prevent infinite loops
  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isInitialized }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};

export default AuthContext;
