import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  BookOpen,
  Clock,
} from "lucide-react";

import API from "../../services/api";
import "./AttendanceCalendar.css";

const STATUS_LABELS = {
  present: "Present",
  late: "Late",
  partial: "Partial",
  absent: "Absent",
  pending_review: "Pending Review",
};

const getDateKey = (date) => {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return null;

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function AttendanceCalendar() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const loadAttendance = useCallback(async () => {
    try {
      setLoading(true);

      const response = await API.get("/attendance/my-summary");

      setAttendance(
        Array.isArray(response.data?.attendance)
          ? response.data.attendance
          : []
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load attendance calendar"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const attendanceByDate = useMemo(() => {
    const grouped = {};

    attendance.forEach((record) => {
      const session = record.sessionId || {};
      const date = session.startTime || record.markedAt;
      const key = date ? getDateKey(date) : null;

      if (!key) return;

      if (!grouped[key]) {
        grouped[key] = [];
      }

      grouped[key].push(record);
    });

    return grouped;
  }, [attendance]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= totalDays; day++) {
      days.push(day);
    }

    return days;
  }, [currentMonth]);

  const monthRecords = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    return attendance.filter((record) => {
      const date = record.sessionId?.startTime || record.markedAt;

      if (!date) return false;

      const parsed = new Date(date);

      return (
        parsed.getFullYear() === year &&
        parsed.getMonth() === month
      );
    });
  }, [attendance, currentMonth]);

  const monthStats = useMemo(() => {
    const stats = {
      total: monthRecords.length,
      present: 0,
      late: 0,
      partial: 0,
      absent: 0,
      pending_review: 0,
    };

    monthRecords.forEach((record) => {
      const status = record.status || "absent";

      if (Object.prototype.hasOwnProperty.call(stats, status)) {
        stats[status]++;
      }
    });

    return stats;
  }, [monthRecords]);

  const selectedRecords = selectedDate
    ? attendanceByDate[selectedDate] || []
    : [];

  const changeMonth = (amount) => {
    setCurrentMonth((previous) => {
      return new Date(
        previous.getFullYear(),
        previous.getMonth() + amount,
        1
      );
    });

    setSelectedDate(null);
  };

  const goToToday = () => {
    const today = new Date();

    setCurrentMonth(
      new Date(today.getFullYear(), today.getMonth(), 1)
    );

    setSelectedDate(getDateKey(today));
  };

  const getDayStatus = (records) => {
    if (!records?.length) return "";

    const statuses = records.map(
      (record) => record.status || "absent"
    );

    if (statuses.includes("absent")) return "absent";
    if (statuses.includes("pending_review")) return "pending_review";
    if (statuses.includes("late")) return "late";
    if (statuses.includes("partial")) return "partial";

    return "present";
  };

  const formatTime = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const monthName = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const todayKey = getDateKey(new Date());

  return (
    <div className="page-container attendance-calendar-page">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">MY RECORDS</span>
          <h1>Attendance Calendar</h1>
          <p>View your attendance day by day and track your classes.</p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadAttendance}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="attendance-calendar-stats">
        {[
          { label: "Total Classes", value: monthStats.total, status: "total" },
          { label: "Present", value: monthStats.present, status: "present" },
          { label: "Late", value: monthStats.late, status: "late" },
          { label: "Partial", value: monthStats.partial, status: "partial" },
          { label: "Absent", value: monthStats.absent, status: "absent" },
        ].map((item) => (
          <div
            className={`calendar-stat-card calendar-stat-${item.status}`}
            key={item.status}
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>

      <div className="calendar-layout">
        <section className="content-card calendar-main-card">
          <div className="calendar-toolbar">
            <div>
              <h2>{monthName}</h2>
              <p>Select a date to view your classes.</p>
            </div>

            <div className="calendar-navigation">
              <button
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft size={20} />
              </button>

              <button
                className="calendar-today-button"
                onClick={goToToday}
              >
                Today
              </button>

              <button
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="calendar-legend">
            {Object.entries(STATUS_LABELS).map(([status, label]) => (
              <span key={status}>
                <i className={`calendar-dot dot-${status}`} />
                {label}
              </span>
            ))}
          </div>

          {loading ? (
            <div className="loading-state">
              Loading attendance calendar...
            </div>
          ) : (
            <div className="calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div className="calendar-weekday" key={day}>
                    {day}
                  </div>
                )
              )}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return (
                    <div
                      className="calendar-empty-cell"
                      key={`empty-${index}`}
                    />
                  );
                }

                const date = new Date(
                  currentMonth.getFullYear(),
                  currentMonth.getMonth(),
                  day
                );

                const dateKey = getDateKey(date);
                const records = attendanceByDate[dateKey] || [];
                const status = getDayStatus(records);

                const isSelected = selectedDate === dateKey;
                const isToday = todayKey === dateKey;

                return (
                  <button
                    key={dateKey}
                    className={[
                      "calendar-day",
                      status ? `calendar-day-${status}` : "",
                      isSelected ? "calendar-day-selected" : "",
                      isToday ? "calendar-day-today" : "",
                    ].join(" ")}
                    onClick={() => setSelectedDate(dateKey)}
                  >
                    <span className="calendar-day-number">{day}</span>

                    {records.length > 0 && (
                      <>
                        <span className="calendar-day-indicator" />
                        <span className="calendar-day-count">
                          {records.length}{" "}
                          {records.length === 1 ? "class" : "classes"}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="calendar-note">
            <CalendarDays size={16} />
            Dates without a marker have no completed attendance session.
          </div>
        </section>

        <aside className="content-card calendar-details-card">
          <div className="calendar-details-heading">
            <div className="calendar-details-icon">
              <CalendarDays size={20} />
            </div>

            <div>
              <h2>Day Details</h2>
              <p>
                {selectedDate
                  ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
                      "en-IN",
                      {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }
                    )
                  : "Select a date"}
              </p>
            </div>
          </div>

          {!selectedDate ? (
            <div className="calendar-detail-empty">
              <CalendarDays size={34} />
              <h3>No date selected</h3>
              <p>Choose any date from the calendar to see attendance.</p>
            </div>
          ) : selectedRecords.length === 0 ? (
            <div className="calendar-detail-empty">
              <BookOpen size={34} />
              <h3>No classes recorded</h3>
              <p>There are no completed attendance sessions on this date.</p>
            </div>
          ) : (
            <div className="calendar-class-list">
              <div className="calendar-class-total">
                {selectedRecords.length}{" "}
                {selectedRecords.length === 1 ? "class" : "classes"} recorded
              </div>

              {selectedRecords.map((record) => {
                const session = record.sessionId || {};
                const status = record.status || "absent";

                return (
                  <div
                    className="calendar-class-item"
                    key={record._id}
                  >
                    <div className="calendar-class-top">
                      <strong>
                        {session.subjectId?.name || "Subject"}
                      </strong>

                      <span className={`calendar-status-badge ${status}`}>
                        {STATUS_LABELS[status] || status}
                      </span>
                    </div>

                    <p>
                      {session.classId?.name || "Class"}
                      {session.classId?.section
                        ? ` - ${session.classId.section}`
                        : ""}
                    </p>

                    <div className="calendar-class-time">
                      <Clock size={14} />
                      {formatTime(session.startTime)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}