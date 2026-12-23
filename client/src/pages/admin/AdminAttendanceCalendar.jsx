import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";

import API from "../../services/api";

const statusConfig = {
  present: {
    label: "Present",
    className: "active",
  },
  late: {
    label: "Late",
    className: "pending",
  },
  partial: {
    label: "Partial",
    className: "pending",
  },
  absent: {
    label: "Absent",
    className: "inactive",
  },
  pending_review: {
    label: "Pending Review",
    className: "pending",
  },
};

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function AdminAttendanceCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [records, setRecords] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    formatDate(new Date())
  );

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const loadCalendar = async () => {
    setLoading(true);

    try {
      const response = await API.get("/reports/attendance", {
        params: {
          startDate: formatDate(firstDay),
          endDate: formatDate(lastDay),
        },
      });

      setRecords(response.data?.records || []);
      setSessions(response.data?.sessions || []);

    } catch (error) {
      console.error("Admin calendar error:", error);

      toast.error(
        error.response?.data?.message ||
        "Unable to load attendance calendar."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendar();
  }, [year, month]);

  const sessionMap = useMemo(() => {
    const map = new Map();

    sessions.forEach((session) => {
      map.set(String(session._id), session);
    });

    return map;
  }, [sessions]);

  const enrichedRecords = useMemo(() => {
    return records.map((record) => {
      const sessionId =
        record.sessionId?._id || record.sessionId;

      const session = sessionMap.get(String(sessionId));

      const date =
        session?.startTime ||
        record.markedAt ||
        record.createdAt;

      return {
        ...record,
        session,
        date,
        dateKey: date
          ? formatDate(new Date(date))
          : "",
      };
    });
  }, [records, sessionMap]);

  const dailyRecords = useMemo(() => {
    const grouped = {};

    enrichedRecords.forEach((record) => {
      if (!record.dateKey) return;

      if (!grouped[record.dateKey]) {
        grouped[record.dateKey] = [];
      }

      grouped[record.dateKey].push(record);
    });

    return grouped;
  }, [enrichedRecords]);

  const selectedRecords = dailyRecords[selectedDate] || [];

  const getDayStats = (dateKey) => {
    const dayRecords = dailyRecords[dateKey] || [];

    return {
      total: dayRecords.length,
      present: dayRecords.filter(
        (item) => item.status === "present"
      ).length,
      late: dayRecords.filter(
        (item) => item.status === "late"
      ).length,
      absent: dayRecords.filter(
        (item) => item.status === "absent"
      ).length,
      partial: dayRecords.filter(
        (item) => item.status === "partial"
      ).length,
    };
  };

  const monthStats = useMemo(() => {
    return {
      total: enrichedRecords.length,

      present: enrichedRecords.filter(
        (item) => item.status === "present"
      ).length,

      late: enrichedRecords.filter(
        (item) => item.status === "late"
      ).length,

      absent: enrichedRecords.filter(
        (item) => item.status === "absent"
      ).length,

      students: new Set(
        enrichedRecords
          .map((item) => item.studentId?._id)
          .filter(Boolean)
      ).size,
    };
  }, [enrichedRecords]);

  const calendarDays = useMemo(() => {
    const days = [];

    const startingDay = firstDay.getDay();

    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  }, [year, month]);

  const changeMonth = (direction) => {
    const nextDate = new Date(
      year,
      month + direction,
      1
    );

    setCurrentDate(nextDate);
    setSelectedDate(formatDate(nextDate));
  };

  const goToToday = () => {
    const today = new Date();

    setCurrentDate(today);
    setSelectedDate(formatDate(today));
  };

  const getStatusClass = (status) => {
    return statusConfig[status]?.className || "pending";
  };

  const getSubjectName = (record) =>
    record.session?.subjectId?.name || "—";

  const getClassName = (record) => {
    const classData = record.session?.classId;

    if (!classData) return "—";

    return `${classData.name || "Class"}${
      classData.section
        ? ` - ${classData.section}`
        : ""
    }`;
  };

  return (
    <div className="page-container">

      {/* HEADER */}

      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            SENTINEL ATTENDANCE
          </span>

          <h1>Attendance Calendar</h1>

          <p>
            Institution-wide attendance overview by date.
          </p>
        </div>

        <div className="toolbar-actions">
          <button
            className="btn-secondary"
            onClick={loadCalendar}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* STATISTICS */}

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-icon">
            <CalendarDays size={21} />
          </div>

          <div>
            <span>Total Records</span>
            <h2>{loading ? "—" : monthStats.total}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <span>Present</span>
            <h2>{loading ? "—" : monthStats.present}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Clock size={21} />
          </div>

          <div>
            <span>Late</span>
            <h2>{loading ? "—" : monthStats.late}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <XCircle size={21} />
          </div>

          <div>
            <span>Absent</span>
            <h2>{loading ? "—" : monthStats.absent}</h2>
          </div>
        </div>

      </div>

      {/* CALENDAR */}

      <div className="content-card">

        <div className="card-toolbar">

          <div>
            <h2>
              <CalendarDays
                size={20}
                style={{
                  display: "inline",
                  marginRight: 8,
                }}
              />

              Monthly Overview
            </h2>

            <p>
              Select a date to view attendance records.
            </p>
          </div>

          <div className="toolbar-actions">

            <button
              className="btn-secondary"
              onClick={goToToday}
            >
              Today
            </button>

            <button
              className="btn-secondary"
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeft size={17} />
            </button>

            <button
              className="btn-secondary"
              onClick={() => changeMonth(1)}
            >
              <ChevronRight size={17} />
            </button>

          </div>

        </div>

        <h2 style={{ marginBottom: 20 }}>
          {currentDate.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
          })}
        </h2>

        {loading ? (
          <div className="loading-state">
            Loading attendance calendar...
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
              gap: 8,
            }}
          >

            {[
              "Sun",
              "Mon",
              "Tue",
              "Wed",
              "Thu",
              "Fri",
              "Sat",
            ].map((day) => (
              <div
                key={day}
                style={{
                  textAlign: "center",
                  fontWeight: 600,
                  padding: 10,
                }}
              >
                {day}
              </div>
            ))}

            {calendarDays.map((date, index) => {
              if (!date) {
                return (
                  <div key={`empty-${index}`} />
                );
              }

              const dateKey = formatDate(date);
              const stats = getDayStats(dateKey);

              const isSelected =
                selectedDate === dateKey;

              const isToday =
                dateKey === formatDate(new Date());

              return (
                <button
                  key={dateKey}
                  onClick={() => setSelectedDate(dateKey)}
                  style={{
                    minHeight: 105,
                    padding: 10,
                    textAlign: "left",
                    borderRadius: 10,
                    border: isSelected
                      ? "2px solid var(--primary, #4f46e5)"
                      : "1px solid var(--border-color, #ddd)",
                    background: isSelected
                      ? "var(--card-hover, #f3f4ff)"
                      : "var(--card-bg, transparent)",
                    cursor: "pointer",
                    color: "inherit",
                  }}
                >

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <strong>{date.getDate()}</strong>

                    {isToday && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      >
                        TODAY
                      </span>
                    )}
                  </div>

                  {stats.total > 0 ? (
                    <>
                      <div
                        style={{
                          fontSize: 12,
                          marginBottom: 4,
                        }}
                      >
                        {stats.total} Records
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 4,
                        }}
                      >
                        {stats.present > 0 && (
                          <span className="status-badge active">
                            P: {stats.present}
                          </span>
                        )}

                        {stats.absent > 0 && (
                          <span className="status-badge inactive">
                            A: {stats.absent}
                          </span>
                        )}

                        {stats.late > 0 && (
                          <span className="status-badge pending">
                            L: {stats.late}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <span
                      style={{
                        fontSize: 11,
                        opacity: 0.6,
                      }}
                    >
                      No records
                    </span>
                  )}

                </button>
              );
            })}

          </div>
        )}

        {/* LEGEND */}

        <div
          className="report-extra-stats"
          style={{ marginTop: 20 }}
        >
          <div>
            <span className="status-badge active">
              Present
            </span>
          </div>

          <div>
            <span className="status-badge inactive">
              Absent
            </span>
          </div>

          <div>
            <span className="status-badge pending">
              Late / Partial
            </span>
          </div>
        </div>

      </div>

      {/* SELECTED DATE DETAILS */}

      <div className="content-card">

        <div className="card-toolbar">

          <div>
            <h2>
              Selected Date Attendance
            </h2>

            <p>
              {new Date(
                `${selectedDate}T00:00:00`
              ).toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>

          <span>
            {selectedRecords.length} Records
          </span>

        </div>

        {selectedRecords.length === 0 ? (
          <div className="empty-state">
            <CalendarDays size={34} />

            <h3>No attendance records</h3>

            <p>
              No attendance has been recorded for this date.
            </p>
          </div>
        ) : (
          <div className="table-wrapper">

            <table className="data-table">

              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {selectedRecords.map((record) => (
                  <tr key={record._id}>

                    <td>
                      {record.studentId?.name ||
                        "Unknown Student"}
                    </td>

                    <td>
                      {record.studentId?.studentId || "—"}
                    </td>

                    <td>
                      {getSubjectName(record)}
                    </td>

                    <td>
                      {getClassName(record)}
                    </td>

                    <td>
                      <span
                        className={`status-badge ${getStatusClass(
                          record.status
                        )}`}
                      >
                        {statusConfig[record.status]?.label ||
                          record.status ||
                          "Unknown"}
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