import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BarChart3,
  Users,
  BookOpen,
  ClipboardCheck,
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";

import API from "../../services/api";
import "./TeacherAnalytics.css";

export default function TeacherAnalytics() {
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);

    try {
      const response = await API.get("/teacher/analytics");

      setAnalytics(response.data?.analytics || null);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load teacher analytics"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const overview = analytics?.overview || {};

  const cards = [
    {
      title: "Assigned Classes",
      value: overview.totalClasses ?? 0,
      icon: BookOpen,
    },
    {
      title: "Assigned Subjects",
      value: overview.totalSubjects ?? 0,
      icon: BarChart3,
    },
    {
      title: "Enrolled Students",
      value: overview.totalStudents ?? 0,
      icon: Users,
    },
    {
      title: "Completed Sessions",
      value: overview.totalSessions ?? 0,
      icon: ClipboardCheck,
    },
  ];

  const getRateClass = (rate) => {
    if (rate >= 75) return "good";
    if (rate >= 60) return "warning";
    return "critical";
  };

  const formatMonth = (month) => {
    if (!month) return "";

    const [year, monthNumber] = month.split("-");
    const date = new Date(Number(year), Number(monthNumber) - 1);

    return date.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="loading-state">
        Loading teacher analytics...
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="page-container">
        <div className="content-card">
          <h2>Analytics unavailable</h2>
          <button
            className="btn-primary"
            onClick={loadAnalytics}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container teacher-analytics">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            TEACHER PERFORMANCE CENTER
          </span>

          <h1>Teacher Analytics</h1>

          <p>
            Review attendance performance across your assigned classes.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadAnalytics}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="teacher-analytics-highlight">
        <div>
          <span>Overall Attendance Rate</span>
          <h2>{overview.attendanceRate ?? 0}%</h2>
          <p>
            Across {overview.totalSessions ?? 0} completed sessions
          </p>
        </div>

        <div className="teacher-analytics-highlight-icon">
          <TrendingUp size={42} />
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="stat-card" key={card.title}>
              <div className="stat-icon">
                <Icon size={21} />
              </div>

              <h3>{card.value}</h3>
              <p>{card.title}</p>
            </div>
          );
        })}
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Attendance Overview</h2>
            <p>Attendance status distribution.</p>
          </div>
        </div>

        <div className="teacher-status-grid">
          {[
            ["Present", overview.present, "present"],
            ["Late", overview.late, "late"],
            ["Partial", overview.partial, "partial"],
            ["Absent", overview.absent, "absent"],
            [
              "Pending Review",
              overview.pendingReview,
              "pending",
            ],
          ].map(([label, value, type]) => (
            <div
              className={`teacher-status-card ${type}`}
              key={label}
            >
              <span>{label}</span>
              <strong>{value ?? 0}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Subject Performance</h2>
            <p>Attendance percentage for each assigned subject.</p>
          </div>
        </div>

        {analytics.subjectPerformance.length === 0 ? (
          <div className="empty-state">
            No subject performance data available.
          </div>
        ) : (
          <div className="teacher-subject-list">
            {analytics.subjectPerformance.map((subject) => (
              <div
                className="teacher-subject-item"
                key={subject.subjectId}
              >
                <div className="teacher-subject-info">
                  <div>
                    <h3>{subject.subjectName}</h3>
                    <p>
                      {subject.subjectCode} · {subject.className}
                    </p>
                  </div>

                  <strong
                    className={getRateClass(subject.attendanceRate)}
                  >
                    {subject.attendanceRate}%
                  </strong>
                </div>

                <div className="teacher-progress-track">
                  <div
                    className={`teacher-progress-fill ${getRateClass(
                      subject.attendanceRate
                    )}`}
                    style={{
                      width: `${Math.min(
                        100,
                        subject.attendanceRate
                      )}%`,
                    }}
                  />
                </div>

                <div className="teacher-subject-footer">
                  <span>
                    {subject.sessions} sessions
                  </span>

                  <span>
                    Present: {subject.present} · Late: {subject.late}
                  </span>

                  <span>
                    Absent: {subject.absent}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Monthly Attendance Trend</h2>
            <p>Attendance performance over recent months.</p>
          </div>
        </div>

        {analytics.monthlyTrend.length === 0 ? (
          <div className="empty-state">
            No monthly trend data available.
          </div>
        ) : (
          <div className="teacher-monthly-list">
            {analytics.monthlyTrend.map((month) => (
              <div
                className="teacher-month-row"
                key={month.month}
              >
                <div className="teacher-month-label">
                  <CalendarDays size={17} />
                  {formatMonth(month.month)}
                </div>

                <div className="teacher-month-progress">
                  <div
                    className="teacher-progress-track"
                  >
                    <div
                      className={`teacher-progress-fill ${getRateClass(
                        month.attendanceRate
                      )}`}
                      style={{
                        width: `${Math.min(
                          100,
                          month.attendanceRate
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <strong>
                  {month.attendanceRate}%
                </strong>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Recent Attendance Sessions</h2>
            <p>Latest completed sessions for your classes.</p>
          </div>

          <button
            className="btn-secondary"
            onClick={() => navigate("/teacher/history")}
          >
            View History
            <ArrowUpRight size={16} />
          </button>
        </div>

        {analytics.recentSessions.length === 0 ? (
          <div className="empty-state">
            No completed sessions available.
          </div>
        ) : (
          <div className="teacher-analytics-table-wrapper">
            <table className="teacher-analytics-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Date</th>
                  <th>Present</th>
                  <th>Late</th>
                  <th>Absent</th>
                  <th>Attendance</th>
                </tr>
              </thead>

              <tbody>
                {analytics.recentSessions.map((session) => (
                  <tr key={session._id}>
                    <td>{session.subject}</td>
                    <td>{session.className}</td>
                    <td>
                      {new Date(
                        session.startTime
                      ).toLocaleDateString("en-IN")}
                    </td>
                    <td>{session.present}</td>
                    <td>{session.late}</td>
                    <td>{session.absent}</td>
                    <td>
                      <strong
                        className={getRateClass(
                          session.attendanceRate
                        )}
                      >
                        {session.attendanceRate}%
                      </strong>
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