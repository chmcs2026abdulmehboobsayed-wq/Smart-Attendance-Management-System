import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CalendarCheck,
  Clock,
  GraduationCap,
  RefreshCw,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import API from "../../services/api";

const getResponseData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function StudentDashboard() {
  const [dashboard, setDashboard] = useState({});
  const [attendanceRecords, setAttendanceRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const results = await Promise.allSettled([
        API.get("/student/dashboard"),
        API.get("/attendance/my-attendance"),
      ]);

      const dashboardResult = results[0];
      const attendanceResult = results[1];

      if (
        dashboardResult.status === "rejected" &&
        attendanceResult.status === "rejected"
      ) {
        throw new Error("Unable to load dashboard information.");
      }

      if (dashboardResult.status === "fulfilled") {
        const data = getResponseData(dashboardResult.value);

        const dashboardData =
          data.dashboard || data.data?.dashboard || {};

        setDashboard(dashboardData);
      }

      if (attendanceResult.status === "fulfilled") {
        const data = getResponseData(attendanceResult.value);

        const attendanceData =
          data.attendance ||
          data.data?.attendance ||
          [];

        setAttendanceRecords(
          Array.isArray(attendanceData) ? attendanceData : []
        );
      }

      if (
        dashboardResult.status === "rejected" ||
        attendanceResult.status === "rejected"
      ) {
        setError(
          "Some dashboard information could not be loaded. Please refresh."
        );
      }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to load dashboard.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const student = dashboard.student || {};

  const presentCount = attendanceRecords.filter(
    (record) => record.status === "present"
  ).length;

  const partialCount = attendanceRecords.filter(
    (record) => record.status === "partial"
  ).length;

  const absentCount = attendanceRecords.filter(
    (record) => record.status === "absent"
  ).length;

  const totalRecords = attendanceRecords.length;

  const attendancePercentage = totalRecords
    ? Math.round((presentCount / totalRecords) * 100)
    : 0;

  const stats = [
    {
      title: "Attendance",
      value: `${attendancePercentage}%`,
      icon: CalendarCheck,
      description: "Fully present sessions",
    },
    {
      title: "My Classes",
      value: dashboard.totalClasses ?? 0,
      icon: GraduationCap,
      description: "Assigned classes",
    },
    {
      title: "My Subjects",
      value: dashboard.totalSubjects ?? 0,
      icon: BookOpen,
      description: "Available subjects",
    },
    {
      title: "Present Sessions",
      value: presentCount,
      icon: Clock,
      description: "Fully attended sessions",
    },
  ];

  const enrolledClasses = Array.isArray(dashboard.classes)
    ? dashboard.classes
    : [];

  const subjects = Array.isArray(dashboard.subjects)
    ? dashboard.subjects
    : [];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">STUDENT PORTAL</span>
          <h1>My Dashboard</h1>
          <p>Your academic activity at a glance.</p>
        </div>

        <button
          className="btn-secondary"
          onClick={() => loadDashboard(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "admin-refresh-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="dashboard-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="dashboard-welcome">
        <div>
          <span className="page-eyebrow">WELCOME BACK</span>

          <h2>{student.name || "Student"}</h2>

          <p>
            Manage your classes, subjects and attendance from your
            Sentinel student portal.
          </p>
        </div>

        <div className="welcome-icon">
          <GraduationCap size={42} />
        </div>
      </div>

      <div className="stats-grid">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.title}>
              <div className="stat-icon">
                <Icon size={21} />
              </div>

              <div>
                <span>{item.title}</span>

                <h2>{loading ? "—" : item.value}</h2>

                <small>{item.description}</small>
              </div>
            </div>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <div className="content-card">
          <div className="card-toolbar">
            <div>
              <h2>Attendance Summary</h2>
              <p>Your recorded attendance status.</p>
            </div>

            <TrendingUp size={22} />
          </div>

          <div className="attendance-overview">
            <div className="attendance-circle">
              <div>
                <strong>
                  {loading ? "—" : `${attendancePercentage}%`}
                </strong>

                <span>Present</span>
              </div>
            </div>

            <div className="profile-details">
              <div>
                <span>Total Sessions</span>
                <strong>{loading ? "—" : totalRecords}</strong>
              </div>

              <div>
                <span>Present</span>
                <strong>{loading ? "—" : presentCount}</strong>
              </div>

              <div>
                <span>Partial</span>
                <strong>{loading ? "—" : partialCount}</strong>
              </div>

              <div>
                <span>Absent</span>
                <strong>{loading ? "—" : absentCount}</strong>
              </div>
            </div>
          </div>

          <p>
            Attendance percentage is calculated using fully present
            sessions divided by all recorded sessions.
          </p>
        </div>

        <div className="content-card">
          <div className="card-toolbar">
            <div>
              <h2>Student Information</h2>
              <p>Your registered details.</p>
            </div>

            <GraduationCap size={22} />
          </div>

          <div className="profile-details">
            <div>
              <span>Full Name</span>
              <strong>{student.name || "—"}</strong>
            </div>

            <div>
              <span>Email</span>
              <strong>{student.email || "—"}</strong>
            </div>

            <div>
              <span>Student ID</span>
              <strong>{student.studentId || "—"}</strong>
            </div>

            <div>
              <span>Class</span>
              <strong>
                {enrolledClasses
                  .map((item) => item.classId?.name)
                  .filter(Boolean)
                  .join(", ") || "Not assigned"}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>My Subjects</h2>
            <p>Subjects available in your enrolled classes.</p>
          </div>

          <BookOpen size={22} />
        </div>

        {loading ? (
          <div className="loading-state">
            Loading subjects...
          </div>
        ) : subjects.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={30} />

            <h3>No subjects available</h3>

            <p>
              Subjects will appear here once they are assigned
              to your class.
            </p>
          </div>
        ) : (
          <div className="entity-grid">
            {subjects.map((subject, index) => (
              <div
                className="entity-card"
                key={subject._id || subject.code || index}
              >
                <div className="entity-icon">
                  <BookOpen size={22} />
                </div>

                <h3>{subject.name}</h3>

                <p>{subject.code || "No code"}</p>

                <small>
                  Faculty: {subject.teacherId?.name || "Not assigned"}
                </small>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}