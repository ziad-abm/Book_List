import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shield, User, Lock, Mail, UserPlus, ArrowLeft, KeyRound, Library } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage({ addToast }) {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [role, setRole] = useState("user");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const newUser = await register({
        username,
        password,
        email,
        first_name: firstName,
        last_name: lastName,
        role,
      });
      if (addToast) {
        addToast("success", `Account created! Welcome ${newUser.username} (${newUser.role.toUpperCase()})`);
      }
      navigate("/");
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.detail || "Failed to create account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-page-card register-page-card">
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
            <h2>Create an Account</h2>
            <p className="login-subtitle">
              Join Book List Library and start managing your book collection
            </p>
          </div>
        </div>

        {errorMsg && <div className="auth-error-alert">{errorMsg}</div>}

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="auth-form mt-2">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-page-username">
                <User size={16} /> Username *
              </label>
              <input
                id="reg-page-username"
                type="text"
                className="form-control"
                placeholder="Choose username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-page-email">
                <Mail size={16} /> Email Address
              </label>
              <input
                id="reg-page-email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-page-fn">First Name</label>
              <input
                id="reg-page-fn"
                type="text"
                className="form-control"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="reg-page-ln">Last Name</label>
              <input
                id="reg-page-ln"
                type="text"
                className="form-control"
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-page-password">
              <KeyRound size={16} /> Password *
            </label>
            <input
              id="reg-page-password"
              type="password"
              className="form-control"
              placeholder="Create password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-page-role">
              <Shield size={16} /> Initial Account Role
            </label>
            <select
              id="reg-page-role"
              className="form-control select-control"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="user">User (Read-only collection view)</option>
              <option value="author">Author (Create & edit owned books)</option>
            </select>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg mt-4"
            disabled={loading}
          >
            <UserPlus size={18} />
            <span>{loading ? "Registering..." : "Create Account"}</span>
          </button>
        </form>

        {/* Footer Links */}
        <div className="login-page-footer">
          <p>
            Already have an account?{" "}
            <Link to="/login" className="auth-link">
              Sign In here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
