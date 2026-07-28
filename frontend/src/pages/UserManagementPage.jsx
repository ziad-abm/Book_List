import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Users, UserPlus, Trash2, Shield, ArrowLeft, Crown, CheckCircle } from "lucide-react";
import { getUsers, createUser, updateUser, deleteUser } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function UserManagementPage({ addToast }) {
  const { user: currentUser, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Create User Form State
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("user");
  const [creating, setCreating] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await getUsers();
      setUsersList(data || []);
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load user management records.");
      if (addToast) addToast("error", "Access denied or failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (!currentUser) {
      navigate("/login");
      return;
    }
    if (!isAdmin) {
      if (addToast) addToast("error", "Access denied. Admin permissions required.");
      navigate("/");
      return;
    }
    fetchUsers();
  }, [currentUser, isAdmin, navigate, fetchUsers, addToast]);

  if (!isAdmin) return null;

  const handleRoleChange = async (userId, targetRole) => {
    try {
      const updated = await updateUser(userId, { role: targetRole });
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u))
      );
      if (addToast) addToast("success", `Role updated to ${targetRole.toUpperCase()}`);
    } catch (err) {
      console.error(err);
      if (addToast) addToast("error", "Failed to update role.");
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUsername || !newPassword) return;

    setCreating(true);
    try {
      await createUser({
        username: newUsername,
        password: newPassword,
        email: newEmail,
        role: newRole,
      });
      if (addToast) addToast("success", `User ${newUsername} created successfully.`);
      setNewUsername("");
      setNewPassword("");
      setNewEmail("");
      setNewRole("user");
      setShowAddUser(false);
      await fetchUsers();
    } catch (err) {
      console.error(err);
      if (addToast) addToast("error", err.response?.data?.detail || "Failed to create user.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async (userToDelete) => {
    if (userToDelete.id === currentUser?.id) {
      if (addToast) addToast("error", "You cannot delete your own admin account.");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete user "${userToDelete.username}"?`)) {
      return;
    }

    try {
      await deleteUser(userToDelete.id);
      if (addToast) addToast("success", `User ${userToDelete.username} deleted.`);
      setUsersList((prev) => prev.filter((u) => u.id !== userToDelete.id));
    } catch (err) {
      console.error(err);
      if (addToast) addToast("error", err.response?.data?.detail || "Failed to delete user.");
    }
  };

  return (
    <div className="user-mgmt-page-wrapper">
      {/* Top Header */}
      <div className="user-mgmt-page-header">
        <div className="flex items-center gap-3">
          <Link to="/" className="btn-back-home">
            <ArrowLeft size={18} />
            <span>Library</span>
          </Link>
          <div className="user-mgmt-title-group">
            <h2>
              <Users className="text-indigo-400 inline mr-2" size={24} />
              User Management & Roles
            </h2>
            <p className="user-mgmt-subtitle">
              Manage registered accounts, assign role permissions, and control user access
            </p>
          </div>
        </div>

        <div className="user-mgmt-header-actions">
          <Link to="/dashboard" className="btn btn-secondary btn-sm">
            <Crown size={16} />
            <span>Dashboard</span>
          </Link>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowAddUser(!showAddUser)}
          >
            <UserPlus size={16} />
            <span>{showAddUser ? "Cancel Add User" : "Create New User"}</span>
          </button>
        </div>
      </div>

      {/* Add User Drawer / Form Card */}
      {showAddUser && (
        <form className="add-user-drawer mt-4" onSubmit={handleCreateUser}>
          <h4>Create New User Account</h4>
          <div className="form-row">
            <div className="form-group">
              <input
                type="text"
                className="form-control"
                placeholder="Username *"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <input
                type="password"
                className="form-control"
                placeholder="Password *"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <input
                type="email"
                className="form-control"
                placeholder="Email address"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <select
                className="form-control select-control"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
              >
                <option value="user">User (Read-only)</option>
                <option value="author">Author (Create & own books)</option>
                <option value="admin">Admin (Full Control)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAddUser(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={creating}>
              {creating ? "Creating..." : "Save User Account"}
            </button>
          </div>
        </form>
      )}

      {errorMsg && <div className="auth-error-alert mt-4">{errorMsg}</div>}

      {/* User Table Card */}
      <div className="user-table-card mt-6">
        {loading ? (
          <div className="p-12 text-center text-slate-400">Loading user accounts...</div>
        ) : (
          <div className="table-responsive">
            <table className="user-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Assigned Role</th>
                  <th>Status</th>
                  <th>Joined Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => (
                  <tr key={u.id} className={u.id === currentUser?.id ? "current-user-row" : ""}>
                    <td>#{u.id}</td>
                    <td className="font-semibold text-slate-100">
                      {u.username}
                      {u.id === currentUser?.id && <span className="you-pill">You</span>}
                    </td>
                    <td>{u.email || "—"}</td>
                    <td>
                      <select
                        className={`role-select role-${u.role}`}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      >
                        <option value="user">User</option>
                        <option value="author">Author</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <span className="status-chip chip-read">Active</span>
                    </td>
                    <td>
                      {u.date_joined ? new Date(u.date_joined).toLocaleDateString() : "—"}
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm text-rose-400 hover:text-rose-300"
                        onClick={() => handleDeleteUser(u)}
                        disabled={u.id === currentUser?.id}
                        title={u.id === currentUser?.id ? "Cannot delete yourself" : "Delete user"}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
