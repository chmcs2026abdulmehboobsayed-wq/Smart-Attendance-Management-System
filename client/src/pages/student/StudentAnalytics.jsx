import { useEffect, useState } from "react";

import {
  CalendarCheck,
  Clock,
  TrendingUp,
  Award,
  RefreshCw,
  BookOpen,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import toast from "react-hot-toast";
import API from "../../services/api";

import "./StudentAnalytics.css";

const STATUS_COLORS = {
  Present: "#16a34a",
  Late: "#eab308",
  Partial: "#3b82f6",
  Absent: "#ef4444",
  Pending: "#8b5cf6",
};

export default function StudentAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      const response = await API.get("/student/analytics");

      setAnalytics(response.data?.analytics || null);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-state">
          Loading student analytics...
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <AlertCircle size={35} />
          <h3>Analytics unavailable</h3>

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

  const {
    summary,
    subjectBreakdown,
    monthlyTrend,
    recentAttendance,
    streak,
  } = analytics;

  const statusData = [
    { name: "Present", value: summary.present },
    { name: "Late", value: summary.late },
    { name: "Partial", value: summary.partial },
    { name: "Absent", value: summary.absent },
    { name: "Pending", value: summary.pendingReview },
  ].filter(item => item.value > 0);

  const statCards = [
    {
      title: "Attendance Rate",
      value: `${summary.attendancePercentage}%`,
      icon: CalendarCheck,
      description: "Overall attendance",
    },
    {
      title: "Total Sessions",
      value: summary.totalSessions,
      icon: BookOpen,
      description: "Completed classes",
    },
    {
      title: "Attended Sessions",
      value: summary.attended,
      icon: CheckCircle,
      description: "Present, late and partial",
    },
    {
      title: "Current Streak",
      value: streak.current,
      icon: TrendingUp,
      description: "Consecutive attended sessions",
    },
  ];

  const getStatusClass = status => {
    return `analytics-status analytics-${status}`;
  };

  return (
    <div className="page-container student-analytics">

      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            PERFORMANCE CENTER
          </span>

          <h1>Student Analytics</h1>

          <p>
            Track your attendance and academic participation.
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

      {/* STATISTICS */}

      <div className="stats-grid">

        {statCards.map(item => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.title}>
              <div className="stat-icon">
                <Icon size={21} />
              </div>

              <div>
                <span>{item.title}</span>
                <h2>{item.value}</h2>
                <small>{item.description}</small>
              </div>
            </div>
          );
        })}

      </div>

      {/* ATTENDANCE STATUS */}

      <div className="analytics-grid">

        <div className="content-card">
          <div className="card-toolbar">
            <div>
              <h2>Attendance Distribution</h2>
              <p>Breakdown of your attendance statuses.</p>
            </div>

            <CalendarCheck size={22} />
          </div>

          {statusData.length === 0 ? (
            <div className="empty-state">
              No attendance data available.
            </div>
          ) : (
            <div className="analytics-chart">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={55}
                    paddingAngle={3}
                  >
                    {statusData.map(item => (
                      <Cell
                        key={item.name}
                        fill={STATUS_COLORS[item.name]}
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* STREAK */}

        <div className="content-card">
          <div className="card-toolbar">
            <div>
              <h2>Attendance Streak</h2>
              <p>Your consecutive attended sessions.</p>
            </div>

            <Award size={22} />
          </div>

          <div className="streak-display">

            <div className="streak-item">
              <span>Current Streak</span>
              <strong>{streak.current}</strong>
              <small>Sessions</small>
            </div>

            <div className="streak-divider" />

            <div className="streak-item">
              <span>Longest Streak</span>
              <strong>{streak.longest}</strong>
              <small>Sessions</small>
            </div>

          </div>

          <div className="streak-message">
            <TrendingUp size={18} />

            {streak.current > 0
              ? `You have attended ${streak.current} consecutive sessions.`
              : "Your next attended session can start a new streak."}
          </div>
        </div>

      </div>

      {/* MONTHLY TREND */}

      <div className="content-card analytics-section">
        <div className="card-toolbar">
          <div>
            <h2>Monthly Attendance Trend</h2>
            <p>Attendance percentage over the last six months.</p>
          </div>

          <TrendingUp size={22} />
        </div>

        <div className="analytics-chart">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={monthlyTrend}>
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="month" />

              <YAxis
                domain={[0, 100]}
                unit="%"
              />

              <Tooltip
                formatter={value => `${value}%`}
              />

              <Legend />

              <Bar
                dataKey="percentage"
                name="Attendance"
                fill="#6366f1"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SUBJECT PERFORMANCE */}

      <div className="content-card analytics-section">

        <div className="card-toolbar">
          <div>
            <h2>Subject-wise Performance</h2>
            <p>Compare your attendance across subjects.</p>
          </div>

          <BookOpen size={22} />
        </div>

        {subjectBreakdown.length === 0 ? (
          <div className="empty-state">
            No subject attendance data available.
          </div>
        ) : (
          <div className="subject-analytics-list">

            {subjectBreakdown.map(subject => (
              <div
                className="subject-analytics-item"
                key={subject.subject}
              >

                <div className="subject-analytics-info">
                  <div>
                    <strong>{subject.subject}</strong>

                    <small>
                      {subject.attended} / {subject.total} attended
                    </small>
                  </div>

                  <strong>
                    {subject.percentage}%
                  </strong>
                </div>

                <div className="analytics-progress">
                  <div
                    style={{
                      width: `${subject.percentage}%`,
                    }}
                  />
                </div>

              </div>
            ))}

          </div>
        )}
      </div>

      {/* RECENT ATTENDANCE */}

      <div className="content-card analytics-section">

        <div className="card-toolbar">
          <div>
            <h2>Recent Attendance</h2>
            <p>Your latest ten completed sessions.</p>
          </div>

          <Clock size={22} />
        </div>

        {recentAttendance.length === 0 ? (
          <div className="empty-state">
            No recent attendance records.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentAttendance.map(item => (
                  <tr key={item.sessionId}>
                    <td>
                      <strong>{item.subject}</strong>
                    </td>

                    <td>
                      {item.date
                        ? new Date(item.date).toLocaleDateString("en-IN")
                        : "—"}
                    </td>

                    <td>
                      <span className={getStatusClass(item.status)}>
                        {item.status.replace("_", " ")}
                      </span>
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