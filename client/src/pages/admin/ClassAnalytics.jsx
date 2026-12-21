import { useEffect, useState } from "react";
import API from "../../services/api";
import "./ClassAnalytics.css";

export default function ClassAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/admin/analytics/classes");

      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load class analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="class-analytics-loading">
        Loading class analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="class-analytics-error">
        <p>{error}</p>
        <button onClick={loadAnalytics}>Retry</button>
      </div>
    );
  }

  const overview = data?.overview || {};
  const classes = data?.classes || [];

  return (
    <div className="class-analytics-page">
      <header className="class-analytics-header">
        <div>
          <span>ADMIN INTELLIGENCE</span>
          <h1>Class-wise Analytics</h1>
          <p>Monitor attendance performance across classes.</p>
        </div>

        <button onClick={loadAnalytics}>
          ↻ Refresh
        </button>
      </header>

      <section className="class-analytics-stats">
        <div className="class-analytics-card">
          <span>Total Classes</span>
          <h2>{overview.totalClasses || 0}</h2>
        </div>

        <div className="class-analytics-card">
          <span>Total Students</span>
          <h2>{overview.totalStudents || 0}</h2>
        </div>

        <div className="class-analytics-card">
          <span>Completed Sessions</span>
          <h2>{overview.totalSessions || 0}</h2>
        </div>

        <div className="class-analytics-card">
          <span>Overall Attendance</span>
          <h2>{overview.overallAttendance || 0}%</h2>
        </div>
      </section>

      <section className="class-analytics-highlights">
        <div className="class-highlight best">
          <span>🏆 Best Performing Class</span>

          <h3>
            {data?.bestPerformingClass
              ? `${data.bestPerformingClass.className} - ${data.bestPerformingClass.section}`
              : "No data available"}
          </h3>

          <strong>
            {data?.bestPerformingClass?.attendancePercentage ?? 0}%
          </strong>
        </div>

        <div className="class-highlight lowest">
          <span>📊 Lowest Performing Class</span>

          <h3>
            {data?.lowestPerformingClass
              ? `${data.lowestPerformingClass.className} - ${data.lowestPerformingClass.section}`
              : "No data available"}
          </h3>

          <strong>
            {data?.lowestPerformingClass?.attendancePercentage ?? 0}%
          </strong>
        </div>
      </section>

      <section className="class-analytics-table-section">
        <h2>Class Performance Overview</h2>

        <div className="class-analytics-table-wrapper">
          <table className="class-analytics-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Students</th>
                <th>Sessions</th>
                <th>Present</th>
                <th>Late</th>
                <th>Absent</th>
                <th>Attendance</th>
                <th>Performance</th>
              </tr>
            </thead>

            <tbody>
              {classes.map((item) => (
                <tr key={item.classId}>
                  <td>
                    <strong>{item.className}</strong>
                    <small>{item.section}</small>
                  </td>

                  <td>{item.totalStudents}</td>
                  <td>{item.totalSessions}</td>
                  <td>{item.present + item.partial}</td>
                  <td>{item.late}</td>
                  <td>{item.absent}</td>

                  <td>
                    <div className="class-percentage">
                      <strong>
                        {item.attendancePercentage}%
                      </strong>

                      <div className="class-progress">
                        <div
                          style={{
                            width: `${Math.min(
                              item.attendancePercentage,
                              100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`class-performance ${item.performance
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {item.performance}
                    </span>
                  </td>
                </tr>
              ))}

              {classes.length === 0 && (
                <tr>
                  <td colSpan="8" className="class-empty">
                    No class records available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}