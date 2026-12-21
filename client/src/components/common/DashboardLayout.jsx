import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  BarChart3,
  Bell,
  Search,
  Menu,
  X,
  CalendarDays,
  UserCheck,
  Activity,
  ShieldCheck,
  LogOut,
  Megaphone,
  History,
  FileText,
  UserCircle,
  Layers,
  ChevronRight,
  Radio,
  Settings,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../notification/NotificationBell";

const navigation = {
  admin: [
    { label: "Overview", path: "/admin", icon: LayoutDashboard },
    { label: "Teachers", path: "/admin/teachers", icon: Users },
    { label: "Students", path: "/admin/students", icon: GraduationCap },

    {
      label: "Registration Requests",
      path: "/admin/registration-requests",
      icon: UserCheck,
    },

    { label: "Classes", path: "/admin/classes", icon: Layers },
    { label: "Subjects", path: "/admin/subjects", icon: BookOpen },
    { label: "Enrollment", path: "/admin/enrollments", icon: UserCheck },

    {
      label: "Class Analytics",
      path: "/admin/class-analytics",
      icon: BarChart3,
    },

    {
      label: "Student Performance",
      path: "/admin/student-performance",
      icon: Activity,
    },

    { label: "Reports", path: "/admin/reports", icon: ClipboardCheck },
    { label: "Export Center", path: "/admin/export-center", icon: FileText },
    { label: "Corrections", path: "/admin/corrections", icon: ClipboardCheck },
    { label: "Audit History", path: "/admin/audit", icon: History },
    { label: "Announcements", path: "/admin/announcements", icon: Megaphone },
    { label: "Notifications", path: "/admin/notifications", icon: Bell },
  ],

  teacher: [
    { label: "Overview", path: "/teacher", icon: LayoutDashboard },
    { label: "My Classes", path: "/teacher/classes", icon: Users },
    { label: "My Subjects", path: "/teacher/subjects", icon: BookOpen },

    {
      label: "Live Attendance",
      path: "/teacher/attendance",
      icon: UserCheck,
    },

    {
      label: "Bulk Attendance",
      path: "/teacher/bulk-attendance",
      icon: ClipboardCheck,
    },

    {
      label: "Attendance History",
      path: "/teacher/history",
      icon: History,
    },

    {
      label: "Classroom Resources",
      path: "/teacher/resources",
      icon: FileText,
    },

    { label: "Analytics", path: "/teacher/analytics", icon: BarChart3 },
    { label: "Corrections", path: "/teacher/corrections", icon: ClipboardCheck },
    { label: "Announcements", path: "/teacher/announcements", icon: Megaphone },
    { label: "Notifications", path: "/teacher/notifications", icon: Bell },
  ],

  student: [
    { label: "Overview", path: "/student", icon: LayoutDashboard },
    { label: "My Classes", path: "/student/classes", icon: Users },
    { label: "My Subjects", path: "/student/subjects", icon: BookOpen },

    {
      label: "Live Attendance",
      path: "/student/live-attendance",
      icon: Radio,
    },

    {
      label: "My Attendance",
      path: "/student/attendance",
      icon: ClipboardCheck,
    },

    {
      label: "Attendance History",
      path: "/student/history",
      icon: History,
    },

    {
      label: "Corrections",
      path: "/student/corrections",
      icon: CalendarDays,
    },

    {
      label: "Study Material",
      path: "/student/materials",
      icon: FileText,
    },

    {
      label: "Announcements",
      path: "/student/announcements",
      icon: Megaphone,
    },

    {
      label: "Analytics",
      path: "/student/analytics",
      icon: BarChart3,
    },

    {
      label: "Attendance Calendar",
      path: "/student/calendar",
      icon: CalendarDays,
    },

    {
      label: "Prediction",
      path: "/student/prediction",
      icon: Activity,
    },

    {
      label: "Activity Timeline",
      path: "/student/activity",
      icon: History,
    },

    {
      label: "Notifications",
      path: "/student/notifications",
      icon: Bell,
    },

    {
      label: "My Profile",
      path: "/student/profile",
      icon: UserCircle,
    },
  ],
};

const roleLabels = {
  admin: "Administrator",
  teacher: "Teacher",
  student: "Student",
};

const profilePaths = {
  student: "/student/profile",
};

export default function DashboardLayout() {
  const { user, role, logout } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  const items = navigation[role] || [];
  const roleLabel = roleLabels[role] || "Member";

  const name = user?.name || user?.fullName || "User";

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const filteredItems = items.filter((item) =>
    item.label.toLowerCase().includes(search.toLowerCase())
  );

  const notificationPath =
    role === "student"
      ? "/student/notifications"
      : role === "teacher"
        ? "/teacher/notifications"
        : "/admin/notifications";

  const handleLogout = () => {
    setSidebarOpen(false);
    logout();
    navigate("/login");
  };

  const handleNavigation = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        {/* BRAND */}
        <div className="sidebar-brand">
          <div className="brand-mark">
            <ShieldCheck size={25} />
          </div>

          <div className="brand-text">
            <h2>SENTINEL</h2>
            <span>SMART ATTENDANCE</span>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* USER */}
        <div className="sidebar-user">
          <div className="sidebar-avatar">{initials || "U"}</div>

          <div className="sidebar-user-info">
            <strong>{name}</strong>
            <span>{roleLabel}</span>
          </div>

          <span className="online-indicator" title="Account active">
            <Activity size={15} />
          </span>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        {/* NAVIGATION */}
        <nav className="sidebar-nav">
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === `/${role}`}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
                  }
                >
                  <Icon size={18} />

                  <span>{item.label}</span>

                  <ChevronRight
                    size={15}
                    className="sidebar-link-arrow"
                  />
                </NavLink>
              );
            })
          ) : (
            <div className="sidebar-no-results">
              <Search size={20} />
              <span>No navigation found</span>
            </div>
          )}
        </nav>

        {/* SIDEBAR FOOTER */}
        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="status-dot" />
            <span>System operational</span>
          </div>

          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>

          <div className="sidebar-version">
            SENTINEL • SMART ATTENDANCE
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>

            <div className="topbar-title">
              <span>CONTROL CENTER</span>
              <strong>{roleLabel} Workspace</strong>
            </div>
          </div>

          <div className="topbar-actions">
            {/* NAVIGATION SEARCH */}
            <div className="topbar-search">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search navigation..."
                aria-label="Search navigation"
              />

              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* NOTIFICATIONS */}
            <NotificationBell path={notificationPath} />

            {/* PROFILE */}
            <div className="topbar-profile">
              <div className="topbar-avatar">{initials || "U"}</div>

              <div className="topbar-profile-info">
                <strong>{name}</strong>
                <span>{roleLabel}</span>
              </div>

              {profilePaths[role] && (
                <button
                  className="profile-settings-button"
                  title="My Profile"
                  aria-label="Open profile"
                  onClick={() => handleNavigation(profilePaths[role])}
                >
                  <Settings size={16} />
                </button>
              )}
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          <Outlet />
        </div>

        <footer className="dashboard-footer">
          <span>SENTINEL SMART ATTENDANCE</span>
          <span>Secure • Reliable • Transparent</span>
        </footer>
      </main>
    </div>
  );
}