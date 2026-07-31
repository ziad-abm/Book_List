import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { BookOpen, Plus, Library, DownloadCloud, Users, LogIn, LogOut, Shield, LayoutDashboard, Bot } from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Navbar({
  onOpenAddForm,
  onOpenImportModal,
  totalBooks,
}) {
  const { user, role, logout, canCreateBook, canImportBooks, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isHome = location.pathname === "/";
  const isDashboard = location.pathname === "/dashboard";
  const isUsers = location.pathname === "/users";

  const handleHomeRefresh = (e) => {
    e.preventDefault();
    window.location.href = "/";
  };

  return (
    <header className="navbar-wrapper">
      <div className="navbar-container">
        {/* Left: Brand Logo (Clicking refreshes and returns to initial home page) */}
        <a
          href="/"
          className="navbar-brand-link"
          onClick={handleHomeRefresh}
          title="Return to initial Book List Library page"
        >
          <div className="navbar-brand">
            <div className="brand-icon-wrapper">
              <Library className="brand-icon" size={28} />
            </div>
            <div className="brand-text">
              <h1>Book List</h1>
              <span className="brand-tagline">Library Management System</span>
            </div>
          </div>
        </a>

        {/* Center: Admin Navigation Links */}
        {user && isAdmin && (
          <div className="nav-center-section">
            <div className="nav-page-links">
              <a
                href="/"
                className={`nav-link-btn ${isHome ? "active" : ""}`}
                onClick={handleHomeRefresh}
                title="Book Collection Library"
              >
                <BookOpen size={16} />
                <span>Library</span>
              </a>

              <Link
                to="/dashboard"
                className={`nav-link-btn ${isDashboard ? "active" : ""}`}
                title="Admin Dashboard"
              >
                <LayoutDashboard size={16} />
                <span>Dashboard</span>
              </Link>

              <Link
                to="/users"
                className={`nav-link-btn ${isUsers ? "active" : ""}`}
                title="User Management"
              >
                <Users size={16} />
                <span>Users</span>
              </Link>
            </div>
          </div>
        )}

        {/* Right: Actions & User Widget */}
        <div className="navbar-actions">
          {totalBooks !== undefined && (
            <div className="books-count-badge">
              <BookOpen size={16} />
              <span>{totalBooks} {totalBooks === 1 ? "book" : "books"}</span>
            </div>
          )}

          {/* AI Assistant Link */}
          <Link
            to="/assistant"
            className={`btn btn-secondary ${location.pathname === "/assistant" ? "active" : ""}`}
            title="AI Library Assistant"
          >
            <Bot size={17} className="text-amber-400" />
            <span>AI Assistant</span>
          </Link>

          {/* Admin Only: Import API */}
          {canImportBooks && (

            <button
              className="btn btn-secondary btn-import"
              onClick={onOpenImportModal}
              title="Import from OpenLibrary API"
            >
              <DownloadCloud size={17} />
              <span>Import API</span>
            </button>
          )}

          {/* Admin & Author: Add Book */}
          {canCreateBook && (
            <button className="btn btn-primary btn-add" onClick={onOpenAddForm}>
              <Plus size={18} />
              <span>Add Book</span>
            </button>
          )}

          {/* User Account / Profile Badge */}
          {user ? (
            <div className="user-profile-widget">
              <div className="user-info-pill">
                <Shield size={14} className={`role-icon role-${role}`} />
                <span className="user-name">{user.username}</span>
                <span className={`role-badge role-badge-${role}`}>
                  {role.toUpperCase()}
                </span>
              </div>
              <button
                className="btn btn-ghost btn-icon btn-logout"
                onClick={logout}
                title="Sign Out"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <button
              className="btn btn-primary btn-signin"
              onClick={() => navigate("/login")}
            >
              <LogIn size={17} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
