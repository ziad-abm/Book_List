import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Lock, LogIn, ArrowLeft, Library } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage({ addToast }) {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const loggedUser = await login(username, password);
      if (addToast) {
        addToast("success", `Welcome back, ${loggedUser.username}! (${loggedUser.role.toUpperCase()})`);
      }
      navigate("/");
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.detail || "Invalid username or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-page-card">
        {/* Top Header & Back Button */}
        <div className="login-page-header">
          <Link to="/" className="btn-back-home" title="Back to Library">
            <ArrowLeft size={18} />
            <span>Back to Library</span>
          </Link>
          <div className="login-brand">
            <div className="brand-icon-wrapper-lg">
              <Library size={32} />
            </div>
            <h2>Sign In to Book List</h2>
            <p className="login-subtitle">
              Enter your credentials to access your library account
            </p>
          </div>
        </div>

        {errorMsg && <div className="auth-error-alert">{errorMsg}</div>}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="auth-form mt-4">
          <div className="form-group">
            <label htmlFor="page-username">
              <User size={16} /> Username
            </label>
            <input
              id="page-username"
              type="text"
              className="form-control"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="page-password">
              <Lock size={16} /> Password
            </label>
            <input
              id="page-password"
              type="password"
              className="form-control"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg mt-4"
            disabled={loading}
          >
            <LogIn size={18} />
            <span>{loading ? "Signing in..." : "Sign In to Account"}</span>
          </button>
        </form>

        {/* Footer Links */}
        <div className="login-page-footer">
          <p>
            Don't have an account?{" "}
            <Link to="/register" className="auth-link">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
