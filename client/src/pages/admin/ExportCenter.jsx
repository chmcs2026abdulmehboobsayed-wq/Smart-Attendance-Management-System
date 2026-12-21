import { useEffect, useMemo, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Filter,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../../services/api";
import "./ExportCenter.css";

const initialFilters = {
  classId: "",
  subjectId: "",
  startDate: "",
  endDate: "",
  status: "",
};

export default function ExportCenter() {
  const [filters, setFilters] = useState(initialFilters);
  const [records, setRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadOptions = async () => {
    try {
      const [classResponse, subjectResponse] = await Promise.allSettled([
        API.get("/admin/classes"),
        API.get("/admin/subjects"),
      ]);

      if (classResponse.status === "fulfilled") {
        setClasses(classResponse.value.data?.classes || []);
      }

      if (subjectResponse.status === "fulfilled") {
        setSubjects(subjectResponse.value.data?.subjects || []);
      }
    } catch {
      toast.error("Unable to load filter options");
    }
  };

  const loadRecords = async () => {
    setLoading(true);

    try {
      const params = {};

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });

      const response = await API.get("/reports/attendance", { params });

      setRecords(response.data?.records || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load attendance records"
      );
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOptions();
  }, []);

  const summary = useMemo(() => {
    const result = {
      total: records.length,
      present: 0,
      late: 0,
      partial: 0,
      absent: 0,
      pending: 0,
    };

    records.forEach((record) => {
      const status = record.status;

      if (status === "present") result.present++;
      else if (status === "late") result.late++;
      else if (status === "partial") result.partial++;
      else if (status === "absent") result.absent++;
      else if (status === "pending_review") result.pending++;
    });

    return result;
  }, [records]);

  const getValue = (value) => {
    if (value === null || value === undefined || value === "") return "N/A";
    return String(value);
  };

  const getStudentName = (record) =>
    record.studentId?.name || "Unknown Student";

  const getStudentId = (record) =>
    record.studentId?.studentId || "N/A";

  const getSubjectName = (record) =>
    record.sessionId?.subjectId?.name || "N/A";

  const getClassName = (record) => {
    const classData = record.sessionId?.classId;

    if (!classData) return "N/A";

    return `${classData.name || ""} ${classData.section || ""}`.trim();
  };

  const getDate = (record) => {
    const date = record.markedAt || record.sessionId?.startTime;

    if (!date) return "N/A";

    return new Date(date).toLocaleString();
  };

  const exportCSV = () => {
    if (!records.length) {
      toast.warning("No records available to export");
      return;
    }

    const headers = [
      "Student Name",
      "Student ID",
      "Subject",
      "Class",
      "Status",
      "Date",
    ];

    const rows = records.map((record) => [
      getStudentName(record),
      getStudentId(record),
      getSubjectName(record),
      getClassName(record),
      record.status,
      getDate(record),
    ]);

    const escapeCSV = (value) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    downloadBlob(blob, "sentinel-attendance-report.csv");

    toast.success("CSV exported successfully");
  };

  const exportExcel = () => {
    if (!records.length) {
      toast.warning("No records available to export");
      return;
    }

    const headers = [
      "Student Name",
      "Student ID",
      "Subject",
      "Class",
      "Status",
      "Date",
    ];

    const rows = records.map((record) => [
      getStudentName(record),
      getStudentId(record),
      getSubjectName(record),
      getClassName(record),
      record.status,
      getDate(record),
    ]);

    const table = `
      <table border="1">
        <thead>
          <tr>${headers.map((h) => `<th>${escapeHTML(h)}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (row) =>
                `<tr>${row
                  .map((value) => `<td>${escapeHTML(value)}</td>`)
                  .join("")}</tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;

    const blob = new Blob(
      [`<html><head><meta charset="UTF-8"></head><body>${table}</body></html>`],
      { type: "application/vnd.ms-excel;charset=utf-8;" }
    );

    downloadBlob(blob, "sentinel-attendance-report.xls");

    toast.success("Excel report exported");
  };

  const exportPDF = () => {
    if (!records.length) {
      toast.warning("No records available to export");
      return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      toast.error("Please allow pop-ups to export PDF");
      return;
    }

    const rows = records
      .map(
        (record) => `
          <tr>
            <td>${escapeHTML(getStudentName(record))}</td>
            <td>${escapeHTML(getStudentId(record))}</td>
            <td>${escapeHTML(getSubjectName(record))}</td>
            <td>${escapeHTML(getClassName(record))}</td>
            <td>${escapeHTML(record.status)}</td>
            <td>${escapeHTML(getDate(record))}</td>
          </tr>
        `
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>SENTINEL Attendance Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            h1 { text-align: center; }
            .summary { margin: 20px 0; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
            th { background: #eee; }
            @media print {
              body { padding: 0; }
              tr { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <h1>SENTINEL Attendance Report</h1>
          <p>Generated: ${escapeHTML(new Date().toLocaleString())}</p>
          <div class="summary">
            <strong>Total:</strong> ${summary.total} |
            <strong>Present:</strong> ${summary.present} |
            <strong>Late:</strong> ${summary.late} |
            <strong>Partial:</strong> ${summary.partial} |
            <strong>Absent:</strong> ${summary.absent}
          </div>
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Student ID</th>
                <th>Subject</th>
                <th>Class</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <script>
            window.onload = () => window.print();
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[character];
    });

  const resetFilters = () => {
    setFilters(initialFilters);
    setRecords([]);
  };

  return (
    <div className="export-center">
      <div className="export-header">
        <div>
          <h1>Export Center</h1>
          <p>Generate and download attendance reports.</p>
        </div>

        <button
          className="export-refresh"
          onClick={loadRecords}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="export-summary">
        {[
          ["Total Records", summary.total],
          ["Present", summary.present],
          ["Late", summary.late],
          ["Partial", summary.partial],
          ["Absent", summary.absent],
          ["Pending", summary.pending],
        ].map(([label, value]) => (
          <div className="export-summary-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <section className="export-panel">
        <h2>
          <Filter size={19} />
          Report Filters
        </h2>

        <div className="export-filters">
          <label>
            Class
            <select
              value={filters.classId}
              onChange={(e) =>
                setFilters({ ...filters, classId: e.target.value })
              }
            >
              <option value="">All Classes</option>
              {classes.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} {item.section}
                </option>
              ))}
            </select>
          </label>

          <label>
            Subject
            <select
              value={filters.subjectId}
              onChange={(e) =>
                setFilters({ ...filters, subjectId: e.target.value })
              }
            >
              <option value="">All Subjects</option>
              {subjects.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Start Date
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                setFilters({ ...filters, startDate: e.target.value })
              }
            />
          </label>

          <label>
            End Date
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                setFilters({ ...filters, endDate: e.target.value })
              }
            />
          </label>

          <label>
            Attendance Status
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="">All Statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="partial">Partial</option>
              <option value="absent">Absent</option>
              <option value="pending_review">Pending Review</option>
            </select>
          </label>
        </div>

        <div className="export-filter-actions">
          <button onClick={loadRecords} disabled={loading}>
            Apply Filters
          </button>

          <button className="secondary" onClick={resetFilters}>
            Reset
          </button>
        </div>
      </section>

      <section className="export-panel">
        <h2>Download Reports</h2>

        <div className="export-downloads">
          <button onClick={exportCSV}>
            <Download size={19} />
            Export CSV
          </button>

          <button onClick={exportExcel}>
            <FileSpreadsheet size={19} />
            Export Excel
          </button>

          <button onClick={exportPDF}>
            <FileText size={19} />
            Export PDF
          </button>
        </div>
      </section>

      <section className="export-panel">
        <div className="export-table-heading">
          <h2>Attendance Records</h2>
          <span>{records.length} records</span>
        </div>

        {loading ? (
          <p className="export-empty">Loading records...</p>
        ) : records.length === 0 ? (
          <p className="export-empty">
            No records loaded. Apply filters to view attendance data.
          </p>
        ) : (
          <div className="export-table-wrapper">
            <table className="export-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record) => (
                  <tr key={record._id}>
                    <td>{getStudentName(record)}</td>
                    <td>{getStudentId(record)}</td>
                    <td>{getSubjectName(record)}</td>
                    <td>{getClassName(record)}</td>
                    <td>
                      <span
                        className={`export-status ${record.status}`}
                      >
                        {record.status?.replace("_", " ")}
                      </span>
                    </td>
                    <td>{getDate(record)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}