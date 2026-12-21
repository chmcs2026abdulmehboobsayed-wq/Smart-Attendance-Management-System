import { useCallback, useEffect, useState } from "react";
import { Check, Clock3, RefreshCw, Search, UserRoundX, X } from "lucide-react";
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
    if (!id) return;

    try {
      setBusyId(id);

      const response = await API.patch(
        `/admin/registration-requests/${id}/approve`
      );

      toast.success(response.data?.message || "Registration approved.");

      setRequests((current) =>
        current.filter((item) => item._id !== id)
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Approval failed.");
    } finally {
      setBusyId("");
    }
  };

  const reject = async (student) => {
    const reason = window.prompt("Reason for rejection (optional):", "");
    if (reason === null) return;

    const id = student._id;

    try {
      setBusyId(id);

      const response = await API.patch(
        `/admin/registration-requests/${id}/reject`,
        { reason: reason.trim() }
      );

      toast.success(response.data?.message || "Registration rejected.");

      setRequests((current) =>
        current.filter((item) => item._id !== id)
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Rejection failed.");
    } finally {
      setBusyId("");
    }
  };

  const filtered = requests.filter((item) =>
    [item.name, item.email, item.studentId].some((value) =>
      value?.toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACCOUNT MANAGEMENT</span>
          <h1>Registration Requests</h1>
          <p>Review and approve new student account registrations.</p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadRequests}
          disabled={loading}
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Clock3 size={22} /></div>
          <div>
            <span>Pending approvals</span>
            <h2>{requests.length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h3>Pending student requests</h3>
            <p>{filtered.length} requests found</p>
          </div>

          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search name, ID or email..."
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
                            {student.name?.charAt(0)?.toUpperCase() || "S"}
                          </div>
                          <strong>{student.name}</strong>
                        </div>
                      </td>

                      <td>{student.studentId || "—"}</td>
                      <td>{student.email}</td>

                      <td>
                        {student.createdAt
                          ? new Date(student.createdAt).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button
                            className="btn-primary btn-small"
                            disabled={busyId === student._id}
                            onClick={() => approve(student)}
                          >
                            <Check size={15} /> Approve
                          </button>

                          <button
                            className="btn-secondary btn-small"
                            disabled={busyId === student._id}
                            onClick={() => reject(student)}
                          >
                            <X size={15} /> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state">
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