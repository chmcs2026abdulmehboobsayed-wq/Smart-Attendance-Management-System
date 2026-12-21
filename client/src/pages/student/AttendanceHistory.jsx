import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Search,
  RefreshCw,
  Download,
  ClipboardList,
} from "lucide-react";
import API from "../../services/api";

export default function AttendanceHistory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);

      const response = await API.get("/attendance/my-attendance");
      const attendance = response.data?.attendance || [];

      setRecords(Array.isArray(attendance) ? attendance : []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load attendance history"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const getStatus = (record) => record.status || "unknown";

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const session = record.sessionId || {};
      const subject = session.subjectId?.name || "";
      const className = session.classId?.name || "";
      const status = getStatus(record);

      const searchText =
        `${subject} ${className} ${status}`.toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());
      const matchesFilter = filter === "all" || status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [records, search, filter]);

  const presentCount = records.filter(
    (record) => getStatus(record) === "present"
  ).length;

  const partialCount = records.filter(
    (record) => getStatus(record) === "partial"
  ).length;

  const absentCount = records.filter(
    (record) => getStatus(record) === "absent"
  ).length;

  const exportCSV = () => {
    if (!filteredRecords.length) {
      toast.error("No attendance records to export");
      return;
    }

    const rows = [
      ["Date", "Subject", "Class", "Status", "Completed Check-ins", "Expected Check-ins"],
      ...filteredRecords.map((record) => {
        const session = record.sessionId || {};

        return [
          session.startTime || "",
          session.subjectId?.name || "",
          session.classId?.name || "",
          record.status || "",
          record.totalCompletedCheckIns ?? record.checkIns?.length ?? 0,
          record.totalExpectedCheckIns ?? 0,
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "sentinel-attendance-history.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime())
      ? "—"
      : parsed.toLocaleString();
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">MY RECORDS</span>
          <h1>Attendance History</h1>
          <p>Review your attendance records across subjects.</p>
        </div>

        <div className="toolbar-actions">
          <button
            className="btn-secondary"
            onClick={loadHistory}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button className="btn-primary" onClick={exportCSV}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <CalendarDays />
          </div>
          <div>
            <h3>{records.length}</h3>
            <p>Total Records</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <ClipboardList />
          </div>
          <div>
            <h3>{presentCount}</h3>
            <p>Present</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CalendarDays />
          </div>
          <div>
            <h3>{partialCount}</h3>
            <p>Partial</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CalendarDays />
          </div>
          <div>
            <h3>{absentCount}</h3>
            <p>Absent</p>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <h2>Attendance Records</h2>

          <div className="toolbar-actions">
            <div className="search-box">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search subject, class or status..."
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All Status</option>
              <option value="present">Present</option>
              <option value="partial">Partial</option>
              <option value="absent">Absent</option>
              <option value="pending_review">Pending Review</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading attendance history...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={36} />
            <h3>No records found</h3>
            <p>Attendance records matching your search will appear here.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Status</th>
                  <th>Check-ins</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => {
                  const session = record.sessionId || {};
                  const status = getStatus(record);

                  return (
                    <tr key={record._id}>
                      <td>{formatDate(session.startTime || record.markedAt)}</td>
                      <td>{session.subjectId?.name || "—"}</td>
                      <td>
                        {session.classId?.name || "—"}
                        {session.classId?.section
                          ? ` - ${session.classId.section}`
                          : ""}
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            status === "present"
                              ? "active"
                              : status === "absent"
                              ? "inactive"
                              : "pending"
                          }`}
                        >
                          {status.replace("_", " ")}
                        </span>
                      </td>
                      <td>
                        {record.totalCompletedCheckIns ?? record.checkIns?.length ?? 0}
                        {" / "}
                        {record.totalExpectedCheckIns ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}