import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ClipboardList,
  Search,
  RefreshCw,
  Download,
  CalendarDays,
} from "lucide-react";
import API from "../../services/api";

export default function AttendanceHistory() {
  const [records, setRecords] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [filters, setFilters] = useState({
    subjectId: "",
    startDate: "",
    endDate: "",
  });

  const loadHistory = async () => {
    setLoading(true);

    try {
      const params = {};

      if (filters.subjectId) params.subjectId = filters.subjectId;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const [reportResponse, subjectResponse] = await Promise.all([
        API.get("/reports/attendance", { params }),
        API.get("/teacher/subjects"),
      ]);

      setRecords(reportResponse.data?.records || []);
      setSubjects(subjectResponse.data?.subjects || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load attendance report"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [filters.subjectId, filters.startDate, filters.endDate]);

  const getStudent = (record) => record.studentId || {};

  const getSession = (record) => record.sessionId || {};

  const getSubject = (record) =>
    getSession(record).subjectId?.name || "—";

  const getClass = (record) => {
    const classData = getSession(record).classId;

    if (!classData) return "—";

    return `${classData.name || "Class"}${
      classData.section ? ` - ${classData.section}` : ""
    }`;
  };

  const getDate = (record) =>
    getSession(record).startTime || record.markedAt || record.createdAt;

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const student = getStudent(record);

      const text = [
        student.name,
        student.email,
        student.studentId,
        getSubject(record),
        getClass(record),
        record.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return text.includes(search.toLowerCase());
    });
  }, [records, search]);

  const exportCSV = () => {
    if (!filteredRecords.length) {
      toast.error("No records to export");
      return;
    }

    const rows = [
      ["Date", "Student", "Student ID", "Subject", "Class", "Status"],
      ...filteredRecords.map((record) => [
        getDate(record)
          ? new Date(getDate(record)).toLocaleDateString()
          : "",
        getStudent(record).name || "",
        getStudent(record).studentId || "",
        getSubject(record),
        getClass(record),
        record.status || "",
      ]),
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
    link.download = "teacher-attendance-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const presentCount = records.filter(
    (record) => record.status === "present"
  ).length;

  const partialCount = records.filter(
    (record) => record.status === "partial"
  ).length;

  const absentCount = records.filter(
    (record) => record.status === "absent"
  ).length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ATTENDANCE MANAGEMENT</span>
          <h1>Attendance History</h1>
          <p>Review attendance records for your assigned subjects.</p>
        </div>

        <div className="toolbar-actions">
          <button className="btn-secondary" onClick={loadHistory}>
            <RefreshCw size={16} /> Refresh
          </button>

          <button className="btn-primary" onClick={exportCSV}>
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><ClipboardList /></div>
          <div>
            <span>Total Records</span>
            <h2>{records.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><CalendarDays /></div>
          <div>
            <span>Present</span>
            <h2>{presentCount}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><CalendarDays /></div>
          <div>
            <span>Partial</span>
            <h2>{partialCount}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><CalendarDays /></div>
          <div>
            <span>Absent</span>
            <h2>{absentCount}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <h2>Attendance Records</h2>

          <div className="toolbar-actions">
            <select
              value={filters.subjectId}
              onChange={(e) =>
                setFilters({ ...filters, subjectId: e.target.value })
              }
            >
              <option value="">All Subjects</option>

              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name} ({subject.code || "No code"})
                </option>
              ))}
            </select>

            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                setFilters({ ...filters, startDate: e.target.value })
              }
              aria-label="Start date"
            />

            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                setFilters({ ...filters, endDate: e.target.value })
              }
              aria-label="End date"
            />

            <div className="search-box">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student or subject..."
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading attendance records...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={36} />
            <h3>No attendance records found</h3>
            <p>Records will appear after attendance sessions.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => {
                  const student = getStudent(record);
                  const status = record.status || "unknown";
                  const date = getDate(record);

                  return (
                    <tr key={record._id}>
                      <td>
                        {date
                          ? new Date(date).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>{student.name || "—"}</td>
                      <td>{student.studentId || "—"}</td>
                      <td>{getSubject(record)}</td>
                      <td>{getClass(record)}</td>

                      <td>
                        <span
                          className={`status-badge ${
                            status === "present"
                              ? "active"
                              : status === "partial"
                              ? "pending"
                              : status === "absent"
                              ? "inactive"
                              : "pending"
                          }`}
                        >
                          {status}
                        </span>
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