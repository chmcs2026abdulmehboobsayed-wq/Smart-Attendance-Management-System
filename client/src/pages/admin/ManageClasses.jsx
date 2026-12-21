import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Search, RefreshCw, GraduationCap, X } from "lucide-react";
import API from "../../services/api";

const initialForm = {
  name: "",
  section: "",
  academicYear: "",
};

export default function ManageClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/classes");
      const data = res.data;

      setClasses(
        data.classes ||
        data.data?.classes ||
        (Array.isArray(data.data) ? data.data : [])
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load classes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      await API.post("/admin/classes", form);
      toast.success("Class created successfully");
      setForm(initialForm);
      setShowForm(false);
      loadClasses();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to create class");
    } finally {
      setSaving(false);
    }
  };

  const filteredClasses = classes.filter((item) => {
    const value = search.toLowerCase();

    return (
      item.name?.toLowerCase().includes(value) ||
      item.section?.toLowerCase().includes(value) ||
      item.academicYear?.toLowerCase().includes(value)
    );
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACADEMIC MANAGEMENT</span>
          <h1>Manage Classes</h1>
          <p>Create and manage academic classes.</p>
        </div>

        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add Class
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><GraduationCap size={22} /></div>
          <div>
            <span>Total Classes</span>
            <h2>{classes.length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h3>Class Directory</h3>
            <p>{filteredClasses.length} classes found</p>
          </div>

          <div className="toolbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search classes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button className="btn-icon" onClick={loadClasses}>
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading classes...</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Section</th>
                  <th>Academic Year</th>
                  <th>Students</th>
                </tr>
              </thead>

              <tbody>
                {filteredClasses.length ? (
                  filteredClasses.map((item) => (
                    <tr key={item._id || item.id}>
                      <td><strong>{item.name || "—"}</strong></td>
                      <td>{item.section || "—"}</td>
                      <td>{item.academicYear || "—"}</td>
                      <td>
                        {item.studentCount ??
                          item.students?.length ??
                          "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="empty-state">
                      No classes found.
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
                <h2>Create Class</h2>
                <p>Add a new academic class.</p>
              </div>

              <button className="btn-icon" onClick={() => setShowForm(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form-grid">
              <label>
                Class Name *
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. TYCS"
                />
              </label>

              <label>
                Section
                <input
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  placeholder="e.g. B4"
                />
              </label>

              <label>
                Academic Year
                <input
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  placeholder="e.g. 2026-2027"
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
                  {saving ? "Creating..." : "Create Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}