import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
  BarChart3,
  RefreshCw,
  Download,
  Users,
  CalendarCheck,
  CalendarX,
  Clock,
  ClipboardList,
  Filter,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import API from "../../services/api";

export default function AttendanceReports() {
  const [records, setRecords] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);

  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    subjectId: "",
    classId: "",
    startDate: "",
    endDate: "",
    status: "",
  });

  const loadReports = async () => {
    setLoading(true);

    try {
      const params = {};

      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          params[key] = value;
        }
      });

      const [
        reportResult,
        subjectResult,
        classResult,
      ] = await Promise.allSettled([
        API.get("/reports/attendance", { params }),
        API.get("/admin/subjects"),
        API.get("/admin/classes"),
      ]);

      if (reportResult.status === "fulfilled") {
        const data = reportResult.value.data;

        setRecords(data?.records || []);
        setSessions(data?.sessions || []);
      } else {
        toast.error(
          reportResult.reason?.response?.data?.message ||
          "Unable to load attendance reports."
        );
      }

      if (subjectResult.status === "fulfilled") {
        setSubjects(
          subjectResult.value.data?.subjects || []
        );
      }

      if (classResult.status === "fulfilled") {
        setClasses(
          classResult.value.data?.classes || []
        );
      }

    } catch (error) {
      console.error("Attendance report error:", error);

      toast.error(
        error.response?.data?.message ||
        "Unable to load reports."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [
    filters.subjectId,
    filters.classId,
    filters.startDate,
    filters.endDate,
    filters.status,
  ]);

  const sessionMap = useMemo(() => {
    const map = new Map();

    sessions.forEach(session => {
      map.set(String(session._id), session);
    });

    return map;
  }, [sessions]);

  const enrichedRecords = useMemo(() => {
    return records.map(record => {
      const sessionId =
        record.sessionId?._id || record.sessionId;

      return {
        ...record,
        session: sessionMap.get(String(sessionId)),
      };
    });
  }, [records, sessionMap]);

  const filteredRecords = enrichedRecords;

  const countStatus = status =>
    filteredRecords.filter(
      record => record.status === status
    ).length;

  const present = countStatus("present");
  const late = countStatus("late");
  const partial = countStatus("partial");
  const absent = countStatus("absent");
  const pending = countStatus("pending_review");

  const total = filteredRecords.length;

  const attended = present + late + partial;

  const attendanceRate = total
    ? Number(
        ((attended / total) * 100).toFixed(2)
      )
    : 0;

  const uniqueStudents = new Set(
    filteredRecords
      .map(record => record.studentId?._id)
      .filter(Boolean)
  ).size;

  const uniqueSessions = new Set(
    filteredRecords
      .map(record => record.session?._id)
      .filter(Boolean)
  ).size;

  const getStudentName = record =>
    record.studentId?.name || "Unknown Student";

  const getStudentId = record =>
    record.studentId?.studentId || "—";

  const getSubjectName = record =>
    record.session?.subjectId?.name || "—";

  const getClassName = record => {
    const classData = record.session?.classId;

    if (!classData) return "—";

    return `${classData.name || "Class"}${
      classData.section
        ? ` - ${classData.section}`
        : ""
    }`;
  };

  const getDate = record =>
    record.session?.startTime ||
    record.markedAt ||
    record.createdAt;

  const chartData = useMemo(() => {
    const grouped = {};

    filteredRecords.forEach(record => {
      const subject = getSubjectName(record);

      if (!grouped[subject]) {
        grouped[subject] = {
          name: subject,
          total: 0,
          attended: 0,
          absent: 0,
          late: 0,
        };
      }

      grouped[subject].total += 1;

      if (
        ["present", "late", "partial"].includes(
          record.status
        )
      ) {
        grouped[subject].attended += 1;
      }

      if (record.status === "absent") {
        grouped[subject].absent += 1;
      }

      if (record.status === "late") {
        grouped[subject].late += 1;
      }
    });

    return Object.values(grouped).map(item => ({
      ...item,

      attendance: item.total
        ? Number(
            (
              (item.attended / item.total) * 100
            ).toFixed(2)
          )
        : 0,
    }));
  }, [filteredRecords]);

  const exportCSV = () => {
    if (!filteredRecords.length) {
      toast.error("No report data to export.");
      return;
    }

    const headers = [
      "Date",
      "Student Name",
      "Student ID",
      "Subject",
      "Class",
      "Status",
    ];

    const rows = filteredRecords.map(record => [
      getDate(record)
        ? new Date(getDate(record)).toLocaleDateString()
        : "",
      getStudentName(record),
      getStudentId(record),
      getSubjectName(record),
      getClassName(record),
      record.status || "",
    ]);

    const csv = [headers, ...rows]
      .map(row =>
        row
          .map(value =>
            `"${String(value).replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "sentinel-advanced-attendance-report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    toast.success("Attendance report exported.");
  };

  const resetFilters = () => {
    setFilters({
      subjectId: "",
      classId: "",
      startDate: "",
      endDate: "",
      status: "",
    });
  };

  const getStatusClass = status => {
    const classes = {
      present: "active",
      late: "pending",
      partial: "pending",
      absent: "inactive",
      pending_review: "pending",
    };

    return classes[status] || "pending";
  };

  return (
    <div className="page-container">

      {/* HEADER */}

      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            SENTINEL ANALYTICS
          </span>

          <h1>Advanced Attendance Reports</h1>

          <p>
            Detailed attendance analysis with advanced filters.
          </p>
        </div>

        <div className="toolbar-actions">
          <button
            className="btn-secondary"
            onClick={loadReports}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="btn-primary"
            onClick={exportCSV}
            disabled={loading || !filteredRecords.length}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* STATISTICS */}

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-icon">
            <ClipboardList size={21} />
          </div>

          <div>
            <span>Total Records</span>
            <h2>{loading ? "—" : total}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CalendarCheck size={21} />
          </div>

          <div>
            <span>Present</span>
            <h2>{loading ? "—" : present}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Clock size={21} />
          </div>

          <div>
            <span>Late</span>
            <h2>{loading ? "—" : late}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CalendarX size={21} />
          </div>

          <div>
            <span>Absent</span>
            <h2>{loading ? "—" : absent}</h2>
          </div>
        </div>

      </div>

      {/* FILTERS */}

      <div className="content-card">

        <div className="card-toolbar">
          <div>
            <h2>
              <Filter
                size={19}
                style={{
                  display: "inline",
                  marginRight: 8,
                }}
              />
              Advanced Filters
            </h2>

            <p>
              Filter reports by class, subject, date and status.
            </p>
          </div>

          <button
            className="btn-secondary"
            onClick={resetFilters}
          >
            Reset Filters
          </button>
        </div>

        <div className="report-filters">

          <div className="form-group">
            <label>Class</label>

            <select
              value={filters.classId}
              onChange={e =>
                setFilters({
                  ...filters,
                  classId: e.target.value,
                })
              }
            >
              <option value="">All Classes</option>

              {classes.map(item => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.name} - {item.section}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Subject</label>

            <select
              value={filters.subjectId}
              onChange={e =>
                setFilters({
                  ...filters,
                  subjectId: e.target.value,
                })
              }
            >
              <option value="">All Subjects</option>

              {subjects.map(item => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.name} ({item.code})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Start Date</label>

            <input
              type="date"
              value={filters.startDate}
              onChange={e =>
                setFilters({
                  ...filters,
                  startDate: e.target.value,
                })
              }
            />
          </div>

          <div className="form-group">
            <label>End Date</label>

            <input
              type="date"
              value={filters.endDate}
              onChange={e =>
                setFilters({
                  ...filters,
                  endDate: e.target.value,
                })
              }
            />
          </div>

          <div className="form-group">
            <label>Attendance Status</label>

            <select
              value={filters.status}
              onChange={e =>
                setFilters({
                  ...filters,
                  status: e.target.value,
                })
              }
            >
              <option value="">All Statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="partial">Partial</option>
              <option value="absent">Absent</option>
              <option value="pending_review">
                Pending Review
              </option>
            </select>
          </div>

        </div>
      </div>

      {/* PERFORMANCE SUMMARY */}

      <div className="content-card">

        <div className="card-toolbar">
          <div>
            <h2>Attendance Summary</h2>
            <p>
              Calculated from the currently filtered records.
            </p>
          </div>

          <BarChart3 size={22} />
        </div>

        <div className="attendance-summary">

          <div>
            <span>Attendance Rate</span>
            <h2>
              {loading ? "—" : `${attendanceRate}%`}
            </h2>
          </div>

          <div>
            <span>Unique Students</span>
            <h2>{loading ? "—" : uniqueStudents}</h2>
          </div>

          <div>
            <span>Sessions Represented</span>
            <h2>{loading ? "—" : uniqueSessions}</h2>
          </div>

        </div>

        <div className="report-extra-stats">
          <div>
            <Users size={18} />
            <span>
              Partial: <strong>{loading ? "—" : partial}</strong>
            </span>
          </div>

          <div>
            <Clock size={18} />
            <span>
              Pending Review: <strong>{loading ? "—" : pending}</strong>
            </span>
          </div>
        </div>

      </div>

      {/* CHART */}

      <div className="content-card">

        <div className="card-toolbar">
          <div>
            <h2>Subject-wise Attendance</h2>
            <p>
              Attendance percentage across filtered subjects.
            </p>
          </div>

          <BarChart3 size={22} />
        </div>

        {loading ? (
          <div className="loading-state">
            Loading analytics...
          </div>
        ) : chartData.length === 0 ? (
          <div className="empty-state">
            <BarChart3 size={34} />
            <h3>No analytics available</h3>
            <p>
              Attendance records will appear here after sessions.
            </p>
          </div>
        ) : (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={chartData}
                margin={{
                  top: 10,
                  right: 20,
                  left: 0,
                  bottom: 10,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis dataKey="name" />

                <YAxis
                  domain={[0, 100]}
                  tickFormatter={value => `${value}%`}
                />

                <Tooltip
                  formatter={value => [
                    `${value}%`,
                    "Attendance",
                  ]}
                />

                <Bar
                  dataKey="attendance"
                  name="Attendance"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

      </div>

      {/* DETAILED RECORDS */}

      <div className="content-card">

        <div className="card-toolbar">
          <div>
            <h2>Detailed Attendance Records</h2>
            <p>
              Individual student attendance entries.
            </p>
          </div>

          <span>
            {filteredRecords.length} Records
          </span>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading records...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={34} />
            <h3>No attendance records found</h3>
            <p>
              Try changing the filters or date range.
            </p>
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
                {filteredRecords.map(record => {
                  const date = getDate(record);

                  return (
                    <tr key={record._id}>
                      <td>
                        {date
                          ? new Date(date).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>{getStudentName(record)}</td>

                      <td>{getStudentId(record)}</td>

                      <td>{getSubjectName(record)}</td>

                      <td>{getClassName(record)}</td>

                      <td>
                        <span
                          className={`status-badge ${getStatusClass(
                            record.status
                          )}`}
                        >
                          {record.status || "unknown"}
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