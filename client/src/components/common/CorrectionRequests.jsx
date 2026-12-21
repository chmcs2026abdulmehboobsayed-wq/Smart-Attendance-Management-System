import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
  ClipboardCheck,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  X,
  Filter,
} from "lucide-react";

import API from "../../services/api";

export default function CorrectionRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [reviewing, setReviewing] = useState(null);
  const [reviewerNote, setReviewerNote] = useState("");

  const loadRequests = async () => {
    setLoading(true);

    try {
      const response = await API.get("/corrections");

      setRequests(response.data?.disputes || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load correction requests"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const getStudent = (item) =>
    item.studentId?.name ||
    item.studentId?.email ||
    "Student";

  const getStudentId = (item) =>
    item.studentId?.studentId || "—";

  const getAttendance = (item) =>
    item.attendanceRecordId || {};

  const getSubject = (item) =>
    getAttendance(item).sessionId?.subjectId?.name || "—";

  const getClass = (item) => {
    const classData = getAttendance(item).sessionId?.classId;

    if (!classData) return "—";

    return `${classData.name || ""} ${classData.section || ""}`.trim();
  };

  const getCurrentStatus = (item) =>
    getAttendance(item).status || "—";

  const getStatusClass = (status) => {
    if (status === "approved") return "active";
    if (status === "rejected") return "inactive";
    return "pending";
  };

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((item) => {
      const searchable = [
        getStudent(item),
        getStudentId(item),
        getSubject(item),
        getClass(item),
        item.reason,
        item.requestedStatus,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchable.includes(query);

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [requests, search, statusFilter]);

  const pendingCount = requests.filter(
    (item) => item.status === "pending"
  ).length;

  const approvedCount = requests.filter(
    (item) => item.status === "approved"
  ).length;

  const rejectedCount = requests.filter(
    (item) => item.status === "rejected"
  ).length;

  const reviewRequest = async (decision) => {
    if (!reviewing || submitting) return;

    setSubmitting(true);

    try {
      await API.patch(
        `/corrections/${reviewing._id}/review`,
        {
          decision,
          reviewerNote: reviewerNote.trim(),
        }
      );

      toast.success(
        decision === "approved"
          ? "Attendance correction approved"
          : "Attendance correction rejected"
      );

      setReviewing(null);
      setReviewerNote("");

      await loadRequests();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to process correction request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            ATTENDANCE SUPPORT
          </span>

          <h1>Correction Requests</h1>

          <p>
            Review student requests and update incorrect attendance entries.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadRequests}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <ClipboardCheck size={21} />
          </div>

          <div>
            <span>Total Requests</span>
            <h2>{requests.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Clock size={21} />
          </div>

          <div>
            <span>Pending</span>
            <h2>{pendingCount}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <span>Approved</span>
            <h2>{approvedCount}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <XCircle size={21} />
          </div>

          <div>
            <span>Rejected</span>
            <h2>{rejectedCount}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Student Correction Requests</h2>
            <p>Review requests from your assigned classes.</p>
          </div>
        </div>

        <div className="correction-toolbar">
          <div className="search-box">
            <Search size={16} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, subject or reason..."
            />
          </div>

          <div className="correction-status-filter">
            <Filter size={16} />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Requests</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading correction requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="empty-state">
            <ClipboardCheck size={36} />
            <h3>No correction requests found</h3>
            <p>Try changing your filters.</p>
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
                  <th>Current Status</th>
                  <th>Requested Status</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((item) => (
                  <tr key={item._id}>
                    <td>{getStudent(item)}</td>

                    <td>{getStudentId(item)}</td>

                    <td>{getSubject(item)}</td>

                    <td>{getClass(item)}</td>

                    <td>{getCurrentStatus(item)}</td>

                    <td>{item.requestedStatus}</td>

                    <td className="reason-cell">
                      {item.reason}
                    </td>

                    <td>
                      <span
                        className={`status-badge ${getStatusClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      {item.status === "pending" ? (
                        <button
                          className="btn-small btn-primary"
                          onClick={() => {
                            setReviewing(item);
                            setReviewerNote("");
                          }}
                        >
                          Review
                        </button>
                      ) : (
                        <span className="table-subtext">
                          Reviewed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reviewing && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (
              e.target === e.currentTarget &&
              !submitting
            ) {
              setReviewing(null);
            }
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2>Review Attendance Correction</h2>
                <p>Check the details before deciding.</p>
              </div>

              <button
                className="btn-icon"
                disabled={submitting}
                onClick={() => setReviewing(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="correction-review-details">
              <p>
                <strong>Student:</strong>{" "}
                {getStudent(reviewing)}
              </p>

              <p>
                <strong>Student ID:</strong>{" "}
                {getStudentId(reviewing)}
              </p>

              <p>
                <strong>Subject:</strong>{" "}
                {getSubject(reviewing)}
              </p>

              <p>
                <strong>Class:</strong>{" "}
                {getClass(reviewing)}
              </p>

              <p>
                <strong>Current Status:</strong>{" "}
                {getCurrentStatus(reviewing)}
              </p>

              <p>
                <strong>Requested Status:</strong>{" "}
                {reviewing.requestedStatus}
              </p>

              <p>
                <strong>Student Reason:</strong>{" "}
                {reviewing.reason}
              </p>
            </div>

            <div className="form-group">
              <label>Reviewer Note</label>

              <textarea
                rows="4"
                maxLength={500}
                value={reviewerNote}
                onChange={(e) =>
                  setReviewerNote(e.target.value)
                }
                placeholder="Enter your review remarks..."
              />
            </div>

            <div className="modal-actions">
              <button
                className="btn-secondary"
                disabled={submitting}
                onClick={() => setReviewing(null)}
              >
                Cancel
              </button>

              <button
                className="btn-secondary danger-action"
                disabled={submitting}
                onClick={() => reviewRequest("rejected")}
              >
                <XCircle size={16} />
                Reject
              </button>

              <button
                className="btn-primary"
                disabled={submitting}
                onClick={() => reviewRequest("approved")}
              >
                <CheckCircle2 size={16} />
                {submitting ? "Processing..." : "Approve"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}