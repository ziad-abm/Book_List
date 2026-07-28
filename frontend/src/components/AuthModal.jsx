import React, { useState } from "react";
import { X, Lock, User, Mail, Shield, LogIn, UserPlus, KeyRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthModal({ isOpen, onClose, addToast }) {
  const { login, register } = useAuth();
  const [activeTab, setActiveTab] = useState("login"); // 'login' or 'register'
  
  // Login form state
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form state
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regFirstName, setRegFirstName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [regRole, setRegRole] = useState("user");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const loggedUser = await login(loginUsername, loginPassword);
      addToast("success", `👋 Welcome back, ${loggedUser.username}! (${loggedUser.role.toUpperCase()})`);
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.detail || "Invalid username or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const newUser = await register({
        username: regUsername,
        password: regPassword,
        email: regEmail,
        first_name: regFirstName,
        last_name: regLastName,
        role: regRole,
      });
      addToast("success", `🎉 Account created! Logged in as ${newUser.username} (${newUser.role.toUpperCase()})`);
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.detail || "Failed to register account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Shield className="title-icon text-indigo-500" size={24} />
            <h2>{activeTab === "login" ? "Account Sign In" : "Create Account"}</h2>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {/* Tab Toggle */}
        <div className="auth-tab-buttons">
          <button
            className={`auth-tab-btn ${activeTab === "login" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("login");
              setErrorMsg("");
            }}
          >
            <LogIn size={16} />
            <span>Sign In</span>
          </button>
          <button
            className={`auth-tab-btn ${activeTab === "register" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("register");
              setErrorMsg("");
            }}
          >
            <UserPlus size={16} />
            <span>Register</span>
          </button>
        </div>

        {errorMsg && <div className="auth-error-alert">{errorMsg}</div>}

        {/* Login Form */}
        {activeTab === "login" ? (
          <form onSubmit={handleLoginSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-username">
                <User size={15} /> Username
              </label>
              <input
                id="login-username"
                type="text"
                className="form-control"
                placeholder="Enter your username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">
                <Lock size={15} /> Password
              </label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                placeholder="Enter password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>

            <div className="modal-footer mt-6">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </div>
          </form>
        ) : (
          /* Register Form */
          <form onSubmit={handleRegisterSubmit} className="auth-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="reg-username">
                  <User size={15} /> Username *
                </label>
                <input
                  id="reg-username"
                  type="text"
                  className="form-control"
                  placeholder="Choose username"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-email">
                  <Mail size={15} /> Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className="form-control"
                  placeholder="email@domain.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="reg-firstname">First Name</label>
                <input
                  id="reg-firstname"
                  type="text"
                  className="form-control"
                  placeholder="First name"
                  value={regFirstName}
                  onChange={(e) => setRegFirstName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="reg-lastname">Last Name</label>
                <input
                  id="reg-lastname"
                  type="text"
                  className="form-control"
                  placeholder="Last name"
                  value={regLastName}
                  onChange={(e) => setRegLastName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">
                <KeyRound size={15} /> Password *
              </label>
              <input
                id="reg-password"
                type="password"
                className="form-control"
                placeholder="Create password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-role">
                <Shield size={15} /> Initial Account Role
              </label>
              <select
                id="reg-role"
                className="form-control select-control"
                value={regRole}
                onChange={(e) => setRegRole(e.target.value)}
              >
                <option value="user">👤 User (Read-only collection access)</option>
                <option value="author">✍️ Author (Create & edit owned books)</option>
                <option value="admin">👑 Admin (Full system control)</option>
              </select>
            </div>

            <div className="modal-footer mt-6">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Creating..." : "Create Account"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
