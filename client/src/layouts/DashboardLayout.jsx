import { useState } from "react";
import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../../components/notification/NotificationBell";

import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  BarChart3,
  Bell,
  Menu,
  X,
  LogOut,
  UserRound,
  Megaphone,
  ClipboardEdit,
  History,
  Layers,
  FolderOpen,
  ChevronRight,
  ShieldCheck,
  Activity,
} from "lucide-react";

const navigation = {
  admin: [
    {
      title: "MAIN",
      items: [
        { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
      ],
    },
    {
      title: "MANAGEMENT",
      items: [
        { label: "Students", path: "/admin/students", icon: Users },
        { label: "Teachers", path: "/admin/teachers", icon: GraduationCap },
        { label: "Classes", path: "/admin/classes", icon: Layers },
        { label: "Subjects", path: "/admin/subjects", icon: BookOpen },
        { label: "Enrollments", path: "/admin/enrollments", icon: UserRound },
      ],
    },
    {
      title: "ATTENDANCE",
      items: [
        { label: "Reports", path: "/admin/reports", icon: BarChart3 },
        { label: "Corrections", path: "/admin/corrections", icon: ClipboardEdit },
      ],
    },
    {
      title: "SYSTEM",
      items: [
        { label: "Announcements", path: "/admin/announcements", icon: Megaphone },
        { label: "Notifications", path: "/admin/notifications", icon: Bell },
        { label: "Audit History", path: "/admin/audit", icon: History },
      ],
    },
  ],

  teacher: [
    {
      title: "MAIN",
      items: [
        { label: "Dashboard", path: "/teacher", icon: LayoutDashboard },
      ],
    },
    {
      title: "ACADEMICS",
      items: [
        { label: "My Classes", path: "/teacher/classes", icon: GraduationCap },
        { label: "My Subjects", path: "/teacher/subjects", icon: BookOpen },
        { label: "Classroom Resources", path: "/teacher/resources", icon: FolderOpen },
      ],
    },
    {
      title: "ATTENDANCE",
      items: [
        { label: "Live Attendance", path: "/teacher/attendance", icon: ClipboardCheck },
        { label: "Attendance History", path: "/teacher/history", icon: History },
        { label: "Correction Review", path: "/teacher/corrections", icon: ClipboardEdit },
      ],
    },
    {
      title: "SYSTEM",
      items: [
        { label: "Announcements", path: "/teacher/announcements", icon: Megaphone },
        { label: "Notifications", path: "/teacher/notifications", icon: Bell },
      ],
    },
  ],

  student: [
    {
      title: "MAIN",
      items: [
        { label: "Dashboard", path: "/student", icon: LayoutDashboard },
      ],
    },
    {
      title: "ACADEMICS",
      items: [
        { label: "My Classes", path: "/student/classes", icon: GraduationCap },
        { label: "My Subjects", path: "/student/subjects", icon: BookOpen },
        { label: "Study Materials", path: "/student/materials", icon: FolderOpen },
      ],
    },
    {
      title: "ATTENDANCE",
      items: [
        { label: "My Attendance", path: "/student/attendance", icon: ClipboardCheck },
        { label: "Attendance History", path: "/student/history", icon: History },
        { label: "Corrections", path: "/student/corrections", icon: ClipboardEdit },
      ],
    },
    {
      title: "SYSTEM",
      items: [
        { label: "Announcements", path: "/student/announcements", icon: Megaphone },
        { label: "Notifications", path: "/student/notifications", icon: Bell },
        { label: "My Profile", path: "/student/profile", icon: UserRound },
      ],
    },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role?.toLowerCase() || "student";
  const sections = navigation[role] || navigation.student;
  const notificationPath = `/${role}/notifications`;

  const currentPage = sections
    .flatMap((section) => section.items)
    .find((item) => {
      if (
        item.path === "/admin" ||
        item.path === "/teacher" ||
        item.path === "/student"
      ) {
        return location.pathname === item.path;
      }

      return (
        location.pathname === item.path ||
        location.pathname.startsWith(item.path + "/")
      );
    });

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="sentinel-layout">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sentinel-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <ShieldCheck size={25} />
          </div>

          <div className="brand-text">
            <h2>SENTINEL</h2>
            <span>SMART ATTENDANCE SYSTEM</span>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="sidebar-user-info">
            <strong>{user?.name || "User"}</strong>
            <span>{role.toUpperCase()}</span>
          </div>

          <Activity size={17} className="online-indicator" />
        </div>

        <nav className="sidebar-navigation">
          {sections.map((section) => (
            <div className="nav-section" key={section.title}>
              <span className="nav-section-title">
                {section.title}
              </span>

              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={
                      item.path === "/admin" ||
                      item.path === "/teacher" ||
                      item.path === "/student"
                    }
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? "active" : ""}`
                    }
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>
                    <ChevronRight size={15} className="nav-arrow" />
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-status">
            <span className="status-dot" />
            System Operational
          </div>

          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={18} />
            Logout
          </button>

          <span className="sidebar-version">
            SENTINEL SYSTEM v1.0
          </span>
        </div>
      </aside>

      <main className="sentinel-main">
        <header className="sentinel-topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              <span>SENTINEL</span>
              <ChevronRight size={15} />
              <strong>{currentPage?.label || "Dashboard"}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <NotificationBell path={notificationPath} />

            <div className="topbar-divider" />

            <div className="topbar-profile">
              <div className="topbar-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="topbar-user-info">
                <strong>{user?.name || "User"}</strong>
                <span>{role}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="sentinel-content">
          <Outlet />
        </div>

        <footer className="sentinel-footer">
          <span>© 2026 SENTINEL Attendance Management System</span>

          <span>
            <ShieldCheck size={14} />
            Secure Academic Environment
          </span>
        </footer>
      </main>
    </div>
  );
}