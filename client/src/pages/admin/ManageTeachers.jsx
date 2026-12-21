import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Search, RefreshCw, Users, X, UserPlus } from "lucide-react";
import API from "../../services/api";

const emptyForm = {
  name: "",
  email: "",
  password: "",
  employeeId: "",
};

export default function ManageTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadTeachers = async () => {
    try {
      setLoading(true);
      const response = await API.get("/admin/teachers");
      const data = response.data;

      setTeachers(
        data.teachers ||
        data.data?.teachers ||
        data.data ||
        []
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load teachers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      await API.post("/admin/teachers", form);

      toast.success("Teacher added successfully");
      setForm(emptyForm);
      setShowForm(false);
      loadTeachers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to add teacher");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (teacher) => {
    try {
      await API.patch(`/admin/users/${teacher._id || teacher.id}/status`, {
        isActive: teacher.isActive === false,
      });

      toast.success("Teacher status updated");
      loadTeachers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Status update failed");
    }
  };

  const filteredTeachers = teachers.filter((teacher) => {
    const value = search.toLowerCase();
    return (
      teacher.name?.toLowerCase().includes(value) ||
      teacher.email?.toLowerCase().includes(value) ||
      teacher.employeeId?.toLowerCase().includes(value)
    );
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ADMINISTRATION</span>
          <h1>Manage Teachers</h1>
          <p>Manage faculty accounts and access.</p>
        </div>

        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add Teacher
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Users size={22} /></div>
          <div>
            <span>Total Teachers</span>
            <h2>{teachers.length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h3>Faculty Directory</h3>
            <p>{filteredTeachers.length} teachers found</p>
          </div>

          <div className="toolbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search teachers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button className="btn-icon" onClick={loadTeachers}>
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading teachers...</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Teacher</th>
                  <th>Employee ID</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredTeachers.length ? (
                  filteredTeachers.map((teacher) => (
                    <tr key={teacher._id || teacher.id}>
                      <td>
                        <div className="user-cell">
                          <div className="user-avatar">
                            {teacher.name?.charAt(0)?.toUpperCase() || "T"}
                          </div>
                          <strong>{teacher.name || "Unnamed"}</strong>
                        </div>
                      </td>
                      <td>{teacher.employeeId || "—"}</td>
                      <td>{teacher.email || "—"}</td>
                      <td>
                        <span className={`status-badge ${teacher.isActive === false ? "inactive" : "active"}`}>
                          {teacher.isActive === false ? "Inactive" : "Active"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn-secondary btn-small"
                          onClick={() => toggleStatus(teacher)}
                        >
                          {teacher.isActive === false ? "Activate" : "Deactivate"}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      No teachers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Add Teacher</h2>
                <p>Create a faculty account.</p>
              </div>
              <button className="btn-icon" onClick={() => setShowForm(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form-grid">
              <label>
                Full Name *
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Teacher name"
                />
              </label>

              <label>
                Email *
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="teacher@example.com"
                />
              </label>

              <label>
                Password *
                <input
                  required
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create password"
                />
              </label>

              <label>
                Employee ID
                <input
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                  placeholder="Employee ID"
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button className="btn-primary" disabled={saving}>
                  <UserPlus size={17} />
                  {saving ? "Creating..." : "Create Teacher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}