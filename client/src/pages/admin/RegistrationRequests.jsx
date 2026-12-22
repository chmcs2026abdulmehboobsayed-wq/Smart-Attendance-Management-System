import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Clock3,
  RefreshCw,
  Search,
  UserRoundX,
  X,
  GraduationCap,
  Building2,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../../services/api";

export default function RegistrationRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);

      const response = await API.get("/admin/registration-requests");

      setRequests(response.data?.requests || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load registration requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const approve = async (student) => {
    const id = student._id;

    if (!id || busyId) return;

    const confirmed = window.confirm(
      `Approve registration for ${student.name}?`
    );

    if (!confirmed) return;

    try {
      setBusyId(id);

      const response = await API.patch(
        `/admin/registration-requests/${id}/approve`
      );

      toast.success(
        response.data?.message || "Registration approved."
      );

      setRequests((current) =>
        current.filter((item) => item._id !== id)
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Approval failed."
      );
    } finally {
      setBusyId("");
    }
  };

  const reject = async (student) => {
    const id = student._id;

    if (!id || busyId) return;

    const reason = window.prompt(
      `Enter rejection reason for ${student.name} (optional):`,
      ""
    );

    if (reason === null) return;

    try {
      setBusyId(id);

      const response = await API.patch(
        `/admin/registration-requests/${id}/reject`,
        {
          reason: reason.trim(),
        }
      );

      toast.success(
        response.data?.message || "Registration rejected."
      );

      setRequests((current) =>
        current.filter((item) => item._id !== id)
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Rejection failed."
      );
    } finally {
      setBusyId("");
    }
  };

  const filtered = requests.filter((item) => {
    const value = search.toLowerCase();

    return [
      item.name,
      item.email,
      item.studentId,
      item.academicYear,
      item.department,
    ].some((field) => field?.toLowerCase().includes(value));
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACCOUNT MANAGEMENT</span>
          <h1>Registration Requests</h1>
          <p>
            Review student details and approve or reject new registrations.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadRequests}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Clock3 size={22} />
          </div>

          <div>
            <span>Pending Approvals</span>
            <h2>{requests.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <GraduationCap size={22} />
          </div>

          <div>
            <span>Filtered Requests</span>
            <h2>{filtered.length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h3>Pending Student Requests</h3>
            <p>{filtered.length} requests found</p>
          </div>

          <div className="search-box">
            <Search size={17} />

            <input
              placeholder="Search name, ID, department..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading registration requests...
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Email</th>
                  <th>Academic Year</th>
                  <th>Department</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filtered.length ? (
                  filtered.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <div className="user-cell">
                          <div className="user-avatar">
                            {student.name
                              ?.charAt(0)
                              ?.toUpperCase() || "S"}
                          </div>

                          <strong>{student.name || "—"}</strong>
                        </div>
                      </td>

                      <td>{student.studentId || "—"}</td>

                      <td>{student.email || "—"}</td>

                      <td>
                        <span className="status-badge">
                          {student.academicYear || "—"}
                        </span>
                      </td>

                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <Building2 size={15} />
                          {student.department || "—"}
                        </div>
                      </td>

                      <td>
                        {student.createdAt
                          ? new Date(
                              student.createdAt
                            ).toLocaleDateString("en-IN")
                          : "—"}
                      </td>

                      <td>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            className="btn-primary btn-small"
                            disabled={busyId === student._id || !!busyId}
                            onClick={() => approve(student)}
                          >
                            <Check size={15} />

                            {busyId === student._id
                              ? "Please wait..."
                              : "Approve"}
                          </button>

                          <button
                            className="btn-secondary btn-small"
                            disabled={busyId === student._id || !!busyId}
                            onClick={() => reject(student)}
                          >
                            <X size={15} />
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="empty-state">
                      <UserRoundX size={22} />

                      <div>
                        {search
                          ? "No matching requests."
                          : "No pending registration requests."}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}