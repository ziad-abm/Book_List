import React, { useState, useEffect, useCallback } from "react";
import { X, Users, UserPlus, Trash2, Shield, AlertCircle, CheckCircle } from "lucide-react";
import { getUsers, createUser, updateUser, deleteUser } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function UserManagementModal({ isOpen, onClose, addToast }) {
  const { user: currentUser } = useAuth();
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
      setErrorMsg("Failed to load user management list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen, fetchUsers]);

  if (!isOpen) return null;

  const handleRoleChange = async (userId, targetRole) => {
    try {
      const updated = await updateUser(userId, { role: targetRole });
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u))
      );
      addToast("success", `✅ Role updated to ${targetRole.toUpperCase()}`);
    } catch (err) {
      console.error(err);
      addToast("error", "❌ Failed to update role.");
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
      addToast("success", `✅ User ${newUsername} created successfully.`);
      setNewUsername("");
      setNewPassword("");
      setNewEmail("");
      setNewRole("user");
      setShowAddUser(false);
      await fetchUsers();
    } catch (err) {
      console.error(err);
      addToast("error", err.response?.data?.detail || "❌ Failed to create user.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async (userToDelete) => {
    if (userToDelete.id === currentUser?.id) {
      addToast("error", "❌ You cannot delete your own admin account.");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete user "${userToDelete.username}"?`)) {
      return;
    }

    try {
      await deleteUser(userToDelete.id);
      addToast("success", `✅ User ${userToDelete.username} deleted.`);
      setUsersList((prev) => prev.filter((u) => u.id !== userToDelete.id));
    } catch (err) {
      console.error(err);
      addToast("error", err.response?.data?.detail || "❌ Failed to delete user.");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content user-mgmt-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Users className="title-icon text-indigo-500" size={24} />
            <h2>User Management & RBAC</h2>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="user-mgmt-actions">
          <p className="user-mgmt-subtitle">
            Manage registered accounts, roles, and administrative permissions.
          </p>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowAddUser(!showAddUser)}
          >
            <UserPlus size={16} />
            <span>{showAddUser ? "Cancel Add User" : "Create New User"}</span>
          </button>
        </div>

        {/* Add User Form Drawer */}
        {showAddUser && (
          <form className="add-user-drawer" onSubmit={handleCreateUser}>
            <h4>Create User Account</h4>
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
                {creating ? "Creating..." : "Save User"}
              </button>
            </div>
          </form>
        )}

        {errorMsg && <div className="auth-error-alert">{errorMsg}</div>}

        {/* User List Table */}
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading user records...</div>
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
                        <option value="user">👤 User</option>
                        <option value="author">✍️ Author</option>
                        <option value="admin">👑 Admin</option>
                      </select>
                    </td>
                    <td>
                      <span className="status-chip chip-read">Active</span>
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
