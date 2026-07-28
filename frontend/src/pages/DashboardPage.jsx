import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  BookmarkCheck,
  Tag,
  TrendingUp,
  Users,
  Shield,
  DownloadCloud,
  ArrowLeft,
  Crown,
  Sparkles,
  BarChart3,
  UserCheck,
  BookMarked,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getBooks, getUsers } from "../services/api";

export default function DashboardPage({ addToast }) {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [booksStats, setBooksStats] = useState({
    total: 0,
    readCount: 0,
    categoriesCount: 0,
    totalPrice: 0,
  });
  const [userStats, setUserStats] = useState({
    totalUsers: 0,
    adminsCount: 0,
    authorsCount: 0,
    regularUsersCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (!isAdmin) {
      if (addToast) addToast("error", "Access denied. Admin permissions required.");
      navigate("/");
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const [booksData, usersData] = await Promise.all([
          getBooks({ page_size: 100 }),
          getUsers(),
        ]);

        const items = booksData.items || [];
        const readCount = items.filter((b) => b.is_read).length;
        const categories = Array.from(new Set(items.map((b) => b.category).filter(Boolean)));
        const totalPrice = items.reduce((acc, b) => acc + Number(b.price || 0), 0);

        setBooksStats({
          total: booksData.total || items.length,
          readCount,
          categoriesCount: categories.length || 1,
          totalPrice,
        });

        const usersList = usersData || [];
        setUserStats({
          totalUsers: usersList.length,
          adminsCount: usersList.filter((u) => u.role === "admin").length,
          authorsCount: usersList.filter((u) => u.role === "author").length,
          regularUsersCount: usersList.filter((u) => u.role === "user").length,
        });
      } catch (err) {
        console.error("Dashboard fetch error:", err);
        if (addToast) addToast("error", "Failed to load dashboard metrics.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, isAdmin, navigate, addToast]);

  if (!isAdmin) return null;

  return (
    <div className="dashboard-page-wrapper">
      {/* Top Header */}
      <div className="dashboard-page-header">
        <div className="flex items-center gap-3">
          <Link to="/" className="btn-back-home">
            <ArrowLeft size={18} />
            <span>Library</span>
          </Link>
          <div className="dashboard-title-group">
            <h2>
              <Crown className="text-amber-400 inline mr-2" size={24} />
              Admin System Dashboard
            </h2>
            <p className="dashboard-subtitle">
              System analytics, inventory statistics, and role breakdowns
            </p>
          </div>
        </div>

        <div className="dashboard-header-actions">
          <Link to="/users" className="btn btn-secondary btn-sm">
            <Users size={16} />
            <span>User Management</span>
          </Link>
          <Link to="/" className="btn btn-primary btn-sm">
            <BookOpen size={16} />
            <span>View Library Collection</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading system metrics...</div>
      ) : (
        <div className="dashboard-grid-content">
          {/* Main 4 Metric Cards Banner */}
          <section className="stats-banner mt-2">
            <div className="stat-card">
              <div className="stat-icon-bg bg-blue">
                <BookOpen size={24} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Total Books</span>
                <span className="stat-value">{booksStats.total}</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon-bg bg-emerald">
                <BookmarkCheck size={24} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Read Books</span>
                <span className="stat-value">{booksStats.readCount}</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon-bg bg-purple">
                <Tag size={24} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Categories</span>
                <span className="stat-value">{booksStats.categoriesCount}</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon-bg bg-amber">
                <TrendingUp size={24} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Page Value</span>
                <span className="stat-value">${booksStats.totalPrice.toFixed(2)}</span>
              </div>
            </div>
          </section>

          {/* Secondary Analytics Grid */}
          <div className="dashboard-secondary-grid mt-6">
            {/* User Roles Breakdown Card */}
            <div className="dash-card">
              <div className="dash-card-header">
                <Users className="text-indigo-400" size={20} />
                <h3>User Accounts & Roles</h3>
              </div>
              <div className="dash-card-body">
                <div className="role-stat-item">
                  <div className="role-stat-left">
                    <Crown size={18} className="text-rose-400" />
                    <span>Administrators</span>
                  </div>
                  <span className="role-stat-count role-badge-admin">{userStats.adminsCount}</span>
                </div>

                <div className="role-stat-item">
                  <div className="role-stat-left">
                    <UserCheck size={18} className="text-purple-400" />
                    <span>Authors</span>
                  </div>
                  <span className="role-stat-count role-badge-author">{userStats.authorsCount}</span>
                </div>

                <div className="role-stat-item">
                  <div className="role-stat-left">
                    <Shield size={18} className="text-blue-400" />
                    <span>Regular Users</span>
                  </div>
                  <span className="role-stat-count role-badge-user">{userStats.regularUsersCount}</span>
                </div>

                <div className="total-users-row">
                  <span>Total Registered Accounts</span>
                  <strong>{userStats.totalUsers}</strong>
                </div>

                <Link to="/users" className="btn btn-secondary btn-block btn-sm mt-4">
                  Manage Users & Roles
                </Link>
              </div>
            </div>

            {/* Quick Actions & Shortcuts Card */}
            <div className="dash-card">
              <div className="dash-card-header">
                <Sparkles className="text-amber-400" size={20} />
                <h3>Admin Quick Actions</h3>
              </div>
              <div className="dash-card-body actions-card-body">
                <button
                  className="quick-action-row"
                  onClick={() => navigate("/users")}
                >
                  <Users size={20} className="text-indigo-400" />
                  <div>
                    <strong>User Management</strong>
                    <p>Create accounts, assign roles, and manage permissions</p>
                  </div>
                </button>

                <button
                  className="quick-action-row"
                  onClick={() => navigate("/")}
                >
                  <BookMarked size={20} className="text-emerald-400" />
                  <div>
                    <strong>Manage Book Collection</strong>
                    <p>View, create, edit, or delete items in the library</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
