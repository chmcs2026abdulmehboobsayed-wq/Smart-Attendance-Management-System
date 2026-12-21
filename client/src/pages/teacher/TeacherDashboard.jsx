import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  GraduationCap,
  BookOpen,
  Users,
  ClipboardCheck,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import API from "../../services/api";

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState({});
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);

    try {
      const response = await API.get("/teacher/dashboard");
      setDashboard(response.data?.dashboard || {});
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const cards = [
    {
      title: "My Classes",
      value: dashboard.totalClasses ?? 0,
      icon: GraduationCap,
      path: "/teacher/classes",
    },
    {
      title: "My Subjects",
      value: dashboard.totalSubjects ?? 0,
      icon: BookOpen,
      path: "/teacher/subjects",
    },
    {
      title: "Enrolled Students",
      value: dashboard.totalEnrolledStudents ?? 0,
      icon: Users,
      path: "/teacher/classes",
    },
    {
      title: "Attendance",
      value: "Manage",
      icon: ClipboardCheck,
      path: "/teacher/live-attendance",
    },
  ];

  if (loading) {
    return <div className="loading-state">Loading teacher dashboard...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">TEACHER CONTROL CENTER</span>
          <h1>Teacher Dashboard</h1>
          <p>Manage your assigned classes, subjects and attendance.</p>
        </div>

        <button className="btn-secondary" onClick={loadDashboard}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="dashboard-welcome">
        <div>
          <span className="page-eyebrow">SENTINEL ACADEMIC SYSTEM</span>
          <h2>Welcome back, {dashboard.teacher?.name || "Teacher"}</h2>
          <p>{dashboard.teacher?.email || "Teacher Portal"}</p>
          <p>
            Employee ID: {dashboard.teacher?.employeeId || "Not assigned"}
          </p>
        </div>

        <div className="welcome-icon">
          <GraduationCap size={42} />
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <button
              className="stat-card"
              key={card.title}
              onClick={() => navigate(card.path)}
              style={{ textAlign: "left", cursor: "pointer" }}
            >
              <div className="stat-card-top">
                <div className="stat-icon">
                  <Icon size={21} />
                </div>
                <ArrowUpRight size={17} />
              </div>

              <h3>{card.value}</h3>
              <p>{card.title}</p>
            </button>
          );
        })}
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Quick Actions</h2>
            <p>Open your teaching workspace.</p>
          </div>
        </div>

        <div className="entity-grid">
          <button
            className="entity-card"
            onClick={() => navigate("/teacher/classes")}
          >
            <div className="entity-icon"><Users /></div>
            <h3>My Classes</h3>
            <p>View your assigned classes and enrolled students.</p>
          </button>

          <button
            className="entity-card"
            onClick={() => navigate("/teacher/subjects")}
          >
            <div className="entity-icon"><BookOpen /></div>
            <h3>My Subjects</h3>
            <p>Access your assigned subjects.</p>
          </button>

          <button
            className="entity-card"
            onClick={() => navigate("/teacher/live-attendance")}
          >
            <div className="entity-icon"><ClipboardCheck /></div>
            <h3>Live Attendance</h3>
            <p>Start and monitor attendance sessions.</p>
          </button>
        </div>
      </div>
    </div>
  );
}