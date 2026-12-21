import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ClipboardCheck,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  X,
} from "lucide-react";
import API from "../../services/api";

export default function CorrectionReview() {
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [reviewing, setReviewing] = useState(null);
  const [remarks, setRemarks] = useState("");

  const loadCorrections = async () => {
    setLoading(true);

    try {
      const response = await API.get("/corrections");

      setCorrections(response.data?.disputes || []);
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
    loadCorrections();
  }, []);

  const reviewCorrection = async (id, decision) => {
    setSubmitting(true);

    try {
      await API.patch(`/corrections/${id}/review`, {
        decision,
        reviewerNote: remarks.trim(),
      });

      toast.success(
        decision === "approved"
          ? "Correction approved successfully"
          : "Correction rejected successfully"
      );

      setReviewing(null);
      setRemarks("");

      await loadCorrections();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to review correction request"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStudent = (item) => {
    const student = item.studentId;

    if (student && typeof student === "object") {
      return student.name || student.email || "Student";
    }

    return "Student";
  };

  const getStudentId = (item) => {
    const student = item.studentId;

    return typeof student === "object"
      ? student.studentId || "—"
      : "—";
  };

  const getAttendance = (item) =>
    item.attendanceRecordId || {};

  const getSubject = (item) => {
    const attendance = getAttendance(item);

    return attendance.sessionId?.subjectId?.name || "—";
  };

  const getCurrentStatus = (item) =>
    getAttendance(item).status || "—";

  const getStatus = (item) =>
    String(item.status || "pending").toLowerCase();

  const filteredCorrections = corrections.filter((item) => {
    const query = search.toLowerCase();

    const searchableText = [
      getStudent(item),
      getStudentId(item),
      item.reason,
      item.requestedStatus,
      item.status,
      getSubject(item),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchableText.includes(query);
  });

  const pendingCount = corrections.filter(
    (item) => getStatus(item) === "pending"
  ).length;

  const approvedCount = corrections.filter(
    (item) => getStatus(item) === "approved"
  ).length;

  const rejectedCount = corrections.filter(
    (item) => getStatus(item) === "rejected"
  ).length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            ATTENDANCE MANAGEMENT
          </span>

          <h1>Correction Review</h1>

          <p>
            Review and manage student attendance correction requests.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadCorrections}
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
            <h2>{corrections.length}</h2>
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
            <h2>Correction Requests</h2>
            <p>Student-submitted attendance disputes.</p>
          </div>

          <div className="search-box">
            <Search size={17} />

            <input
              placeholder="Search student, subject or reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading correction requests...
          </div>
        ) : filteredCorrections.length === 0 ? (
          <div className="empty-state">
            <ClipboardCheck size={32} />
            <h3>No correction requests found</h3>
            <p>Student requests will appear here.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Subject</th>
                  <th>Current Status</th>
                  <th>Requested Status</th>
                  <th>Reason</th>
                  <th>Review Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCorrections.map((item) => {
                  const status = getStatus(item);
                  const isPending = status === "pending";

                  return (
                    <tr key={item._id}>
                      <td>{getStudent(item)}</td>

                      <td>{getStudentId(item)}</td>

                      <td>{getSubject(item)}</td>

                      <td>{getCurrentStatus(item)}</td>

                      <td>{item.requestedStatus || "—"}</td>

                      <td className="reason-cell">
                        {item.reason || "No reason provided"}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${
                            status === "approved"
                              ? "active"
                              : status === "rejected"
                              ? "inactive"
                              : "pending"
                          }`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        {isPending ? (
                          <button
                            className="btn-small btn-primary"
                            onClick={() => {
                              setReviewing(item);
                              setRemarks("");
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
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reviewing && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setReviewing(null);
            }
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2>Review Correction</h2>
                <p>
                  Review the student's request before making a decision.
                </p>
              </div>

              <button
                className="btn-icon"
                onClick={() => setReviewing(null)}
                disabled={submitting}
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
                <strong>Subject:</strong>{" "}
                {getSubject(reviewing)}
              </p>

              <p>
                <strong>Current status:</strong>{" "}
                {getCurrentStatus(reviewing)}
              </p>

              <p>
                <strong>Requested status:</strong>{" "}
                {reviewing.requestedStatus}
              </p>

              <p>
                <strong>Reason:</strong>{" "}
                {reviewing.reason}
              </p>
            </div>

            <div className="form-group">
              <label>Reviewer Note (Optional)</label>

              <textarea
                rows="4"
                maxLength="500"
                placeholder="Enter review remarks..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>

            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setReviewing(null)}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                className="btn-secondary danger-action"
                onClick={() =>
                  reviewCorrection(reviewing._id, "rejected")
                }
                disabled={submitting}
              >
                <XCircle size={16} />
                Reject
              </button>

              <button
                className="btn-primary"
                onClick={() =>
                  reviewCorrection(reviewing._id, "approved")
                }
                disabled={submitting}
              >
                <CheckCircle2 size={16} />
                Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}