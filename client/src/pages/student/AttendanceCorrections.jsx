import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ClipboardCheck,
  Plus,
  RefreshCw,
  X,
  Send,
  Clock,
} from "lucide-react";
import API from "../../services/api";

export default function AttendanceCorrections() {
  const [requests, setRequests] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    attendanceRecordId: "",
    requestedStatus: "present",
    reason: "",
  });

  const loadData = async () => {
    setLoading(true);

    try {
      const [requestResponse, attendanceResponse] = await Promise.all([
        API.get("/corrections/my-disputes"),
        API.get("/attendance/my-attendance"),
      ]);

      setRequests(requestResponse.data?.disputes || []);
      setRecords(attendanceResponse.data?.attendance || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load attendance correction data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.attendanceRecordId || !form.reason.trim()) {
      toast.error("Select an attendance record and enter a reason");
      return;
    }

    setSubmitting(true);

    try {
      await API.post("/corrections", {
        attendanceRecordId: form.attendanceRecordId,
        requestedStatus: form.requestedStatus,
        reason: form.reason.trim(),
      });

      toast.success("Correction request submitted successfully");

      setForm({
        attendanceRecordId: "",
        requestedStatus: "present",
        reason: "",
      });

      setShowForm(false);
      await loadData();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to submit correction request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getRequestStatus = (status) => {
    if (status === "approved") return "active";
    if (status === "rejected") return "inactive";
    return "pending";
  };

  const getRecordLabel = (record) => {
    const session = record.sessionId || {};
    const subject = session.subjectId?.name || "Subject";
    const date = session.startTime
      ? new Date(session.startTime).toLocaleDateString()
      : "Date unavailable";

    return `${subject} — ${date} — ${record.status}`;
  };

  const pendingCount = requests.filter(
    (request) => request.status === "pending"
  ).length;

  const requestedRecordIds = new Set(
    requests
      .filter((request) => request.status === "pending")
      .map((request) =>
        String(
          request.attendanceRecordId?._id ||
            request.attendanceRecordId
        )
      )
  );

  const selectableRecords = records.filter(
    (record) => !requestedRecordIds.has(String(record._id))
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ATTENDANCE SUPPORT</span>
          <h1>Attendance Corrections</h1>
          <p>Request a review if you believe an attendance entry is incorrect.</p>
        </div>

        <div className="toolbar-actions">
          <button className="btn-secondary" onClick={loadData}>
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            className="btn-primary"
            onClick={() => setShowForm(true)}
            disabled={selectableRecords.length === 0}
          >
            <Plus size={16} /> New Request
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><ClipboardCheck /></div>
          <div>
            <span>Total Requests</span>
            <h2>{requests.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><Clock /></div>
          <div>
            <span>Pending Requests</span>
            <h2>{pendingCount}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>My Correction Requests</h2>
            <p>Track the review status of your requests.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading requests...</div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <ClipboardCheck size={36} />
            <h3>No correction requests</h3>
            <p>Your submitted requests will appear here.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Record ID</th>
                  <th>Previous Status</th>
                  <th>Requested Status</th>
                  <th>Reason</th>
                  <th>Review Status</th>
                  <th>Reviewer Note</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {requests.map((request) => {
                  const record = request.attendanceRecordId || {};

                  return (
                    <tr key={request._id}>
                      <td>
                        {String(record._id || request._id).slice(-8)}
                      </td>

                      <td>{record.status || "—"}</td>

                      <td>{request.requestedStatus || "—"}</td>

                      <td>{request.reason || "—"}</td>

                      <td>
                        <span
                          className={`status-badge ${getRequestStatus(
                            request.status
                          )}`}
                        >
                          {request.status || "pending"}
                        </span>
                      </td>

                      <td>{request.reviewerNote || "—"}</td>

                      <td>
                        {request.createdAt
                          ? new Date(request.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2>New Correction Request</h2>
                <p>Select the attendance record that needs review.</p>
              </div>

              <button
                className="btn-icon"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Attendance Record *</label>

                <select
                  value={form.attendanceRecordId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      attendanceRecordId: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select attendance record</option>

                  {selectableRecords.map((record) => (
                    <option key={record._id} value={record._id}>
                      {getRecordLabel(record)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Requested Attendance Status *</label>

                <select
                  value={form.requestedStatus}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      requestedStatus: e.target.value,
                    })
                  }
                >
                  <option value="present">Present</option>
                  <option value="partial">Partial</option>
                  <option value="absent">Absent</option>
                </select>
              </div>

              <div className="form-group">
                <label>Reason for Correction *</label>

                <textarea
                  rows="4"
                  maxLength="500"
                  value={form.reason}
                  onChange={(e) =>
                    setForm({ ...form, reason: e.target.value })
                  }
                  placeholder="Explain why this attendance entry needs review..."
                  required
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  className="btn-primary"
                  type="submit"
                  disabled={submitting}
                >
                  <Send size={16} />
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}