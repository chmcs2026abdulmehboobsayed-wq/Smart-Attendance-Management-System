import { Link } from "react-router-dom";
import {
  ShieldCheck,
  GraduationCap,
  Users,
  ArrowRight,
  ClipboardCheck,
  Bell,
  BarChart3,
  LockKeyhole,
} from "lucide-react";

const roles = [
  {
    title: "Administrator",
    description:
      "Manage students, teachers, classes, attendance and institutional reports.",
    path: "/admin-login",
    icon: ShieldCheck,
    label: "ADMIN PORTAL",
  },
  {
    title: "Teacher",
    description:
      "Manage classroom attendance, subjects, announcements and study materials.",
    path: "/teacher-login",
    icon: GraduationCap,
    label: "TEACHER PORTAL",
  },
  {
    title: "Student",
    description:
      "View attendance, check-in to active sessions and access learning resources.",
    path: "/student-login",
    icon: Users,
    label: "STUDENT PORTAL",
  },
];

const features = [
  {
    icon: ClipboardCheck,
    title: "Smart Attendance",
    description: "Manage classroom attendance digitally.",
  },
  {
    icon: BarChart3,
    title: "Detailed Analytics",
    description: "Understand attendance with useful reports.",
  },
  {
    icon: Bell,
    title: "Live Notifications",
    description: "Stay updated with important activities.",
  },
  {
    icon: LockKeyhole,
    title: "Role-Based Access",
    description: "Separate and protected user portals.",
  },
];

export default function RoleSelection() {
  return (
    <main className="sentinel-home">
      <nav className="sentinel-navbar">
        <Link to="/" className="sentinel-brand">
          <span className="sentinel-brand-icon">
            <ShieldCheck size={25} />
          </span>

          <span>
            <strong>SENTINEL</strong>
            <small>SMART ATTENDANCE SYSTEM</small>
          </span>
        </Link>

        <div className="sentinel-nav-right">
          <span className="sentinel-system-status">
            <span className="sentinel-status-dot" />
            SYSTEM PORTAL
          </span>

          <Link to="/student-login" className="sentinel-nav-login">
            Login <ArrowRight size={15} />
          </Link>
        </div>
      </nav>

      <section className="sentinel-hero">
        <div className="sentinel-hero-content">
          <span className="sentinel-eyebrow">
            NEXT-GENERATION ATTENDANCE MANAGEMENT
          </span>

          <h1>
            Smarter Attendance.
            <br />
            <span>Simpler Management.</span>
          </h1>

          <p>
            A centralized platform for administrators, teachers and
            students to manage attendance, classroom activities and
            academic information.
          </p>

          <a href="#portals" className="sentinel-primary-button">
            Explore Portals <ArrowRight size={18} />
          </a>

          <div className="sentinel-hero-trust">
            <ShieldCheck size={17} />
            Secure role-based access
          </div>
        </div>

        <div className="sentinel-hero-visual">
          <div className="sentinel-visual-card">
            <div className="sentinel-visual-top">
              <div>
                <span>ATTENDANCE OVERVIEW</span>
                <h3>Smart Classroom</h3>
              </div>

              <div className="sentinel-visual-icon">
                <ClipboardCheck size={23} />
              </div>
            </div>

            <div className="sentinel-visual-circle">
              <div className="sentinel-circle-inner">
                <strong>LIVE</strong>
                <span>Attendance</span>
              </div>
            </div>

            <div className="sentinel-visual-bottom">
              <div>
                <strong>24/7</strong>
                <span>Platform Access</span>
              </div>

              <div>
                <strong>3</strong>
                <span>User Portals</span>
              </div>
            </div>
          </div>

          <div className="sentinel-floating-card">
            <ShieldCheck size={18} />
            Secure Access
          </div>
        </div>
      </section>

      <section className="sentinel-portals" id="portals">
        <div className="sentinel-section-heading">
          <span>CHOOSE YOUR WORKSPACE</span>
          <h2>Access Your Portal</h2>
          <p>Select your account type to continue.</p>
        </div>

        <div className="sentinel-role-grid">
          {roles.map((role) => {
            const Icon = role.icon;

            return (
              <Link
                to={role.path}
                className="sentinel-role-card"
                key={role.title}
              >
                <div className="sentinel-role-card-top">
                  <span className="sentinel-role-icon">
                    <Icon size={27} />
                  </span>

                  <span className="sentinel-role-label">
                    {role.label}
                  </span>
                </div>

                <h3>{role.title}</h3>

                <p>{role.description}</p>

                <div className="sentinel-role-action">
                  Continue to portal
                  <ArrowRight size={17} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="sentinel-features">
        <div className="sentinel-section-heading">
          <span>ONE CONNECTED PLATFORM</span>
          <h2>Everything in One Place</h2>
        </div>

        <div className="sentinel-feature-grid">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div className="sentinel-feature-item" key={feature.title}>
                <div className="sentinel-feature-icon">
                  <Icon size={22} />
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="sentinel-footer">
        <Link to="/" className="sentinel-footer-brand">
          SENTINEL
        </Link>

        <span>Smart Attendance Management System</span>

        <span>© {new Date().getFullYear()} SENTINEL</span>
      </footer>
    </main>
  );
}