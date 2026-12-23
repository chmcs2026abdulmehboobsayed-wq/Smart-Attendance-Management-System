import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  GraduationCap,
  School,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  BookOpen,
  BarChart3,
  ShieldCheck,
  Activity,
  UserCheck,
  UserX,
  ChevronRight,
} from "lucide-react";

import API from "../../services/api";
import "./AdminDashboard.css";

const getArray = (response, key) => {
  const data = response?.data?.data ?? response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];

  return [];
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "U";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const results = await Promise.allSettled([
        API.get("/admin/students"),
        API.get("/admin/teachers"),
        API.get("/admin/classes"),
      ]);

      const failed = results.filter(
        (result) => result.status === "rejected"
      );

      if (failed.length === results.length) {
        throw new Error("Unable to load dashboard information.");
      }

      if (results[0].status === "fulfilled") {
        setStudents(getArray(results[0].value, "students"));
      }

      if (results[1].status === "fulfilled") {
        setTeachers(getArray(results[1].value, "teachers"));
      }

      if (results[2].status === "fulfilled") {
        setClasses(getArray(results[2].value, "classes"));
      }

      if (failed.length > 0) {
        setError(
          "Some dashboard information could not be loaded. Please refresh."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const activeStudents = students.filter(
    (student) => student.isActive !== false
  ).length;

  const inactiveStudents = students.length - activeStudents;

  const activeTeachers = teachers.filter(
    (teacher) => teacher.isActive !== false
  ).length;

  const inactiveTeachers = teachers.length - activeTeachers;

  const stats = [
    {
      title: "Total Students",
      value: students.length,
      description: `${activeStudents} active students`,
      icon: GraduationCap,
      color: "indigo",
    },
    {
      title: "Total Teachers",
      value: teachers.length,
      description: `${activeTeachers} active teachers`,
      icon: Users,
      color: "purple",
    },
    {
      title: "Total Classes",
      value: classes.length,
      description: "Registered academic classes",
      icon: School,
      color: "green",
    },
    {
      title: "Inactive Users",
      value: inactiveStudents + inactiveTeachers,
      description: `${inactiveStudents} students · ${inactiveTeachers} teachers`,
      icon: AlertTriangle,
      color: "orange",
    },
  ];

  const quickActions = [
    {
      title: "Manage Students",
      description: "Student accounts and records",
      icon: GraduationCap,
      path: "/admin/students",
      color: "indigo",
    },
    {
      title: "Manage Teachers",
      description: "Teacher accounts and access",
      icon: Users,
      path: "/admin/teachers",
      color: "purple",
    },
    {
      title: "Manage Classes",
      description: "Organize academic classes",
      icon: School,
      path: "/admin/classes",
      color: "green",
    },
    {
      title: "Manage Subjects",
      description: "Subjects and assignments",
      icon: BookOpen,
      path: "/admin/subjects",
      color: "orange",
    },
    {
      title: "Attendance Reports",
      description: "Review attendance records",
      icon: BarChart3,
      path: "/admin/reports",
      color: "blue",
    },
    {
      title: "Class Analytics",
      description: "Explore class performance",
      icon: Activity,
      path: "/admin/class-analytics",
      color: "pink",
    },
  ];

  if (loading) {
    return (
      <div className="admin-dashboard-loading">
        <div className="admin-dashboard-spinner" />
        <span>Preparing your dashboard...</span>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <section className="admin-welcome">
        <div className="admin-welcome-content">
          <div className="admin-dashboard-eyebrow">
            <ShieldCheck size={15} />
            SENTINEL MANAGEMENT
          </div>

          <h1>Admin Dashboard</h1>

          <p>
            Manage your institution, monitor users and oversee
            academic activities from one place.
          </p>
        </div>

        <button
          className="admin-refresh-button"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "admin-refresh-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>

        <div className="admin-welcome-decoration">
          <ShieldCheck size={115} />
        </div>
      </section>

      {error && (
        <div className="admin-dashboard-error" role="alert">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      <section className="admin-overview-heading">
        <div>
          <h2>Institution Overview</h2>
          <p>A snapshot of your institution's current records.</p>
        </div>

        <span className="admin-live-status">
          <span />
          Live overview
        </span>
      </section>

      <section className="admin-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              className={`admin-stat-card ${stat.color}`}
              key={stat.title}
            >
              <div className="admin-stat-top">
                <span>{stat.title}</span>

                <div className="admin-stat-icon">
                  <Icon size={22} />
                </div>
              </div>

              <h3>{stat.value}</h3>

              <div className="admin-stat-bottom">
                <span>{stat.description}</span>
                <ArrowUpRight size={17} />
              </div>
            </article>
          );
        })}
      </section>

      <section className="admin-dashboard-section">
        <div className="admin-section-heading">
          <div>
            <h2>Quick Access</h2>
            <p>Frequently used management modules.</p>
          </div>
        </div>

        <div className="admin-quick-actions">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                className="admin-action-card"
                key={action.title}
                onClick={() => navigate(action.path)}
              >
                <div className={`admin-action-icon ${action.color}`}>
                  <Icon size={22} />
                </div>

                <div className="admin-action-content">
                  <strong>{action.title}</strong>
                  <span>{action.description}</span>
                </div>

                <ChevronRight
                  size={19}
                  className="admin-action-arrow"
                />
              </button>
            );
          })}
        </div>
      </section>

      <section className="admin-dashboard-section">
        <div className="admin-section-heading">
          <div>
            <h2>User Activity</h2>
            <p>Active and inactive account distribution.</p>
          </div>
        </div>

        <div className="admin-user-overview">
          <div className="admin-user-overview-card">
            <div className="admin-user-overview-icon students">
              <UserCheck size={23} />
            </div>

            <div className="admin-user-overview-info">
              <span>Active Students</span>
              <strong>{activeStudents}</strong>
            </div>

            <span className="admin-overview-percentage">
              {students.length
                ? Math.round(
                    (activeStudents / students.length) * 100
                  )
                : 0}
              %
            </span>
          </div>

          <div className="admin-user-overview-card">
            <div className="admin-user-overview-icon teachers">
              <Users size={23} />
            </div>

            <div className="admin-user-overview-info">
              <span>Active Teachers</span>
              <strong>{activeTeachers}</strong>
            </div>

            <span className="admin-overview-percentage">
              {teachers.length
                ? Math.round(
                    (activeTeachers / teachers.length) * 100
                  )
                : 0}
              %
            </span>
          </div>

          <div className="admin-user-overview-card">
            <div className="admin-user-overview-icon inactive">
              <UserX size={23} />
            </div>

            <div className="admin-user-overview-info">
              <span>Inactive Accounts</span>
              <strong>{inactiveStudents + inactiveTeachers}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="admin-dashboard-section">
        <div className="admin-section-heading">
          <div>
            <h2>Recently Added Students</h2>
            <p>Latest student accounts registered in SENTINEL.</p>
          </div>

          <button
            className="admin-view-all"
            onClick={() => navigate("/admin/students")}
          >
            View all <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-dashboard-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Student ID</th>
                <th>Email</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {students.slice(-5).reverse().map((student, index) => (
                <tr key={student._id || student.email || index}>
                  <td>
                    <div className="admin-user-cell">
                      <div className="admin-user-avatar">
                        {getInitials(student.name)}
                      </div>

                      <strong>
                        {student.name || "Unnamed Student"}
                      </strong>
                    </div>
                  </td>

                  <td>{student.studentId || "—"}</td>
                  <td>{student.email || "—"}</td>

                  <td>
                    <span
                      className={`admin-status ${
                        student.isActive === false
                          ? "inactive"
                          : "active"
                      }`}
                    >
                      {student.isActive === false ? "Inactive" : "Active"}
                    </span>
                  </td>
                </tr>
              ))}

              {!students.length && (
                <tr>
                  <td colSpan="4" className="admin-empty-cell">
                    No student records available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-dashboard-section">
        <div className="admin-section-heading">
          <div>
            <h2>Recently Added Teachers</h2>
            <p>Latest teacher accounts registered in SENTINEL.</p>
          </div>

          <button
            className="admin-view-all"
            onClick={() => navigate("/admin/teachers")}
          >
            View all <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-dashboard-table">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Employee ID</th>
                <th>Email</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {teachers.slice(-5).reverse().map((teacher, index) => (
                <tr key={teacher._id || teacher.email || index}>
                  <td>
                    <div className="admin-user-cell">
                      <div className="admin-user-avatar purple-avatar">
                        {getInitials(teacher.name)}
                      </div>

                      <strong>
                        {teacher.name || "Unnamed Teacher"}
                      </strong>
                    </div>
                  </td>

                  <td>{teacher.employeeId || "—"}</td>
                  <td>{teacher.email || "—"}</td>

                  <td>
                    <span
                      className={`admin-status ${
                        teacher.isActive === false
                          ? "inactive"
                          : "active"
                      }`}
                    >
                      {teacher.isActive === false ? "Inactive" : "Active"}
                    </span>
                  </td>
                </tr>
              ))}

              {!teachers.length && (
                <tr>
                  <td colSpan="4" className="admin-empty-cell">
                    No teacher records available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="admin-dashboard-footer">
        <ShieldCheck size={15} />
        SENTINEL · Smart Attendance Management System
      </footer>
    </div>
  );
}