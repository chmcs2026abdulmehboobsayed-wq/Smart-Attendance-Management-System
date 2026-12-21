import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  RefreshCw,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../../services/api";

import "./AttendancePrediction.css";

const REQUIRED_ATTENDANCE = 75;
const FUTURE_SESSIONS = 5;

const isAttended = (status) =>
  ["present", "late", "partial"].includes(status);

const calculateRequiredClasses = (attended, total) => {
  if (!total || attended / total >= REQUIRED_ATTENDANCE / 100) {
    return 0;
  }

  return Math.ceil(
    (
      REQUIRED_ATTENDANCE * total - 100 * attended
    ) /
    (100 - REQUIRED_ATTENDANCE)
  );
};

const getLevel = (percentage) => {
  if (percentage >= REQUIRED_ATTENDANCE) return "safe";
  if (percentage >= 60) return "warning";
  return "critical";
};

export default function AttendancePrediction() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPrediction = async () => {
    try {
      setLoading(true);

      const response = await API.get("/student/analytics");

      setAnalytics(response.data?.analytics || null);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to load attendance prediction."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrediction();
  }, []);

  const prediction = useMemo(() => {
    if (!analytics) return null;

    const summary = analytics.summary || {};
    const recent = analytics.recentAttendance || [];
    const subjects = analytics.subjectBreakdown || [];

    const total = Number(summary.totalSessions || 0);
    const attended = Number(summary.attended || 0);

    const currentPercentage = total
      ? (attended / total) * 100
      : 0;

    const recentAttended = recent.filter(item =>
      isAttended(item.status)
    ).length;

    const recentRate = recent.length
      ? recentAttended / recent.length
      : null;

    const projectedAttended =
      recentRate === null
        ? null
        : attended + recentRate * FUTURE_SESSIONS;

    const projectedTotal = total + FUTURE_SESSIONS;

    const projectedPercentage =
      projectedAttended === null
        ? null
        : (projectedAttended / projectedTotal) * 100;

    const subjectPredictions = subjects.map(subject => {
      const subjectTotal = Number(subject.total || 0);
      const subjectAttended = Number(subject.attended || 0);

      const percentage = subjectTotal
        ? (subjectAttended / subjectTotal) * 100
        : 0;

      const requiredClasses = calculateRequiredClasses(
        subjectAttended,
        subjectTotal
      );

      return {
        ...subject,
        currentPercentage: percentage,
        requiredClasses,
        level: getLevel(percentage),
      };
    });

    return {
      total,
      attended,
      currentPercentage,
      recentRate,
      recentCount: recent.length,
      projectedPercentage,
      subjectPredictions,
      requiredClasses: calculateRequiredClasses(attended, total),
      level: getLevel(currentPercentage),
    };
  }, [analytics]);

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-state">
          Loading attendance prediction...
        </div>
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <AlertTriangle size={32} />
          <h3>Prediction unavailable</h3>

          <button
            className="btn-primary"
            onClick={loadPrediction}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const hasData = prediction.total > 0;

  return (
    <div className="page-container attendance-prediction">

      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            SMART PERFORMANCE
          </span>

          <h1>Attendance Prediction</h1>

          <p>
            Understand your attendance trend and upcoming projection.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadPrediction}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {!hasData ? (
        <div className="content-card prediction-empty">
          <CalendarCheck size={38} />
          <h2>Not enough attendance data</h2>
          <p>
            Your prediction will appear after completed attendance
            sessions become available.
          </p>
        </div>
      ) : (
        <>
          <div className="prediction-notice">
            <Activity size={19} />
            <div>
              <strong>How this prediction works</strong>
              <p>
                The estimate uses your latest {prediction.recentCount}
                {" "}attendance records to project the next{" "}
                {FUTURE_SESSIONS} sessions. It is an estimate, not a
                guarantee.
              </p>
            </div>
          </div>

          <div className="prediction-stats">

            <div className="prediction-card">
              <div className="prediction-card-icon">
                <CalendarCheck size={21} />
              </div>

              <span>Current Attendance</span>

              <h2>
                {prediction.currentPercentage.toFixed(1)}%
              </h2>

              <small>
                {prediction.attended} of {prediction.total} sessions
              </small>
            </div>

            <div className="prediction-card">
              <div className="prediction-card-icon">
                <Target size={21} />
              </div>

              <span>Projected Attendance</span>

              <h2>
                {prediction.projectedPercentage === null
                  ? "—"
                  : `${prediction.projectedPercentage.toFixed(1)}%`}
              </h2>

              <small>
                After the next {FUTURE_SESSIONS} sessions
              </small>
            </div>

            <div className="prediction-card">
              <div className="prediction-card-icon">
                <BookOpen size={21} />
              </div>

              <span>Classes to Reach 75%</span>

              <h2>{prediction.requiredClasses}</h2>

              <small>
                Assuming you attend every upcoming class
              </small>
            </div>

          </div>

          <div className={`prediction-status ${prediction.level}`}>
            {prediction.level === "safe" ? (
              <TrendingUp size={24} />
            ) : (
              <TrendingDown size={24} />
            )}

            <div>
              <strong>
                {prediction.level === "safe"
                  ? "Attendance is currently on track"
                  : prediction.level === "warning"
                  ? "Attendance needs improvement"
                  : "Attendance is critically low"}
              </strong>

              <p>
                {prediction.level === "safe"
                  ? "Continue attending classes regularly to maintain your percentage."
                  : `Your current attendance is below ${REQUIRED_ATTENDANCE}%. Attend upcoming classes consistently.`}
              </p>
            </div>
          </div>

          <div className="content-card prediction-section">
            <div className="card-toolbar">
              <div>
                <h2>Recent Attendance Trend</h2>
                <p>
                  Based on your latest {prediction.recentCount} completed
                  attendance records.
                </p>
              </div>

              <Activity size={22} />
            </div>

            <div className="trend-comparison">
              <div>
                <span>Recent attendance rate</span>
                <strong>
                  {prediction.recentRate === null
                    ? "Not available"
                    : `${(prediction.recentRate * 100).toFixed(1)}%`}
                </strong>
              </div>

              <div>
                <span>Current overall rate</span>
                <strong>
                  {prediction.currentPercentage.toFixed(1)}%
                </strong>
              </div>
            </div>

            <div className="prediction-progress">
              <div
                className="prediction-progress-fill"
                style={{
                  width: `${Math.min(
                    prediction.currentPercentage,
                    100
                  )}%`,
                }}
              />
              <span className="required-marker">
                75%
              </span>
            </div>

            <div className="prediction-progress-labels">
              <span>0%</span>
              <span>Required: 75%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="content-card prediction-section">
            <div className="card-toolbar">
              <div>
                <h2>Subject-wise Prediction</h2>
                <p>
                  Your current attendance position in each subject.
                </p>
              </div>

              <BookOpen size={22} />
            </div>

            {prediction.subjectPredictions.length === 0 ? (
              <div className="empty-state">
                No subject attendance data available.
              </div>
            ) : (
              <div className="prediction-subject-list">
                {prediction.subjectPredictions.map((subject, index) => (
                  <div
                    className="prediction-subject"
                    key={`${subject.subject}-${index}`}
                  >
                    <div className="prediction-subject-heading">
                      <div>
                        <strong>{subject.subject}</strong>

                        <small>
                          {subject.attended} / {subject.total} attended
                        </small>
                      </div>

                      <span className={`prediction-tag ${subject.level}`}>
                        {subject.currentPercentage.toFixed(1)}%
                      </span>
                    </div>

                    <div className="prediction-progress subject-progress">
                      <div
                        className="prediction-progress-fill"
                        style={{
                          width: `${Math.min(
                            subject.currentPercentage,
                            100
                          )}%`,
                        }}
                      />
                    </div>

                    <div className="prediction-subject-footer">
                      <span>
                        {subject.requiredClasses > 0
                          ? `Attend next ${subject.requiredClasses} classes consecutively to reach 75%.`
                          : "Currently meeting the 75% requirement."}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="prediction-tip">
            <AlertTriangle size={19} />

            <p>
              Prediction assumes the next five sessions follow your
              recent attendance rate. Actual attendance can change
              depending on future classes and records.
            </p>
          </div>
        </>
      )}
    </div>
  );
}