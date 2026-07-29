import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { LogOut } from "lucide-react";
import { useCurrentUser } from "../hooks/auth/useCurrentUser";
import { useLogin } from "../hooks/auth/useLogin";
import { useRegister } from "../hooks/auth/useRegister";
import { useLogout } from "../hooks/auth/useLogout";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { data: user, isLoading: loading, refetch: checkAuth } = useCurrentUser();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const performLogout = useLogout();

  const token = localStorage.getItem("token");

  useEffect(() => {
    const handleAuthExpired = () => {
      performLogout();
    };

    window.addEventListener("auth-expired", handleAuthExpired);
    return () => window.removeEventListener("auth-expired", handleAuthExpired);
  }, [performLogout]);

  // Login action
  const login = async (username, password) => {
    const data = await loginMutation.mutateAsync({ username, password });
    return data.user;
  };

  // Register action
  const register = async (userData) => {
    const data = await registerMutation.mutateAsync(userData);
    return data.user;
  };

  // Animated Logout action with refresh to initial home page
  const logout = useCallback(() => {
    setIsLoggingOut(true);

    setTimeout(() => {
      performLogout();
      // Perform a clean refresh & return to initial home page
      window.location.href = "/";
    }, 900);
  }, [performLogout]);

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
    user: user || null,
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
