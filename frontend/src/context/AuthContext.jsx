import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { LogOut, Sparkles } from "lucide-react";
import { loginUser, registerUser, getMeUser } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Check auth session on startup
  const checkAuth = useCallback(async () => {
    const savedToken = localStorage.getItem("token");
    if (!savedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    try {
      const userData = await getMeUser();
      setUser(userData);
      setToken(savedToken);
    } catch (err) {
      console.warn("Session expired or invalid token:", err);
      localStorage.removeItem("token");
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    const handleAuthExpired = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener("auth-expired", handleAuthExpired);
    return () => window.removeEventListener("auth-expired", handleAuthExpired);
  }, [checkAuth]);

  // Login action
  const login = async (username, password) => {
    const data = await loginUser({ username, password });
    localStorage.setItem("token", data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // Register action
  const register = async (userData) => {
    const data = await registerUser(userData);
    localStorage.setItem("token", data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // Animated Logout action with refresh to initial home page
  const logout = useCallback(() => {
    setIsLoggingOut(true);

    setTimeout(() => {
      localStorage.removeItem("token");
      setToken(null);
      setUser(null);

      // Perform a clean refresh & return to initial home page
      window.location.href = "/";
    }, 900);
  }, []);

  // Role permissions
  const role = user?.role || "user";
  const isAdmin = role === "admin";
  const isAuthor = role === "author";
  const isUser = role === "user" || !user;

  const canCreateBook = Boolean(user && (isAdmin || isAuthor));
  const canImportBooks = Boolean(user && isAdmin);
  const canManageUsers = Boolean(user && isAdmin);

  const canModifyBook = (book) => {
    if (!user || !book) return false;
    if (isAdmin) return true;
    if (isAuthor) {
      if (!book.owner_id && !book.owner_username) return false; // Imported books can only be deleted/modified by Admin
      return book.owner_id === user.id || book.owner_username === user.username;
    }
    return false;
  };


  const value = {
    user,
    token,
    role,
    loading,
    isLoggingOut,
    login,
    register,
    logout,
    checkAuth,
    isAdmin,
    isAuthor,
    isUser,
    canCreateBook,
    canImportBooks,
    canManageUsers,
    canModifyBook,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}

      {/* Fullscreen Logout Animation Overlay */}
      {isLoggingOut && (
        <div className="logout-overlay-backdrop">
          <div className="logout-anim-card">
            <div className="logout-icon-ring animate-pulse">
              <LogOut className="logout-icon-svg" size={32} />
            </div>
            <h3>Signing Out...</h3>
            <p>Returning to initial library page</p>
            <div className="logout-progress-bar">
              <div className="logout-progress-fill"></div>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
