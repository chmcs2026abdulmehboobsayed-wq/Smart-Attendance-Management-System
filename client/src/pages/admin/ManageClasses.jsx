import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  Search,
  RefreshCw,
  GraduationCap,
  X,
  Pencil,
  Power,
  Users,
} from "lucide-react";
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
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  const loadClasses = async () => {
    try {
      setLoading(true);

      const res = await API.get("/admin/classes");
      const data = res.data;

      const list =
        data.classes ||
        data.data?.classes ||
        (Array.isArray(data.data) ? data.data : []);

      setClasses(Array.isArray(list) ? list : []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load classes"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item._id);

    setForm({
      name: item.name || "",
      section: item.section || "",
      academicYear: item.academicYear || "",
    });

    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.section.trim() || !form.academicYear.trim()) {
      toast.error("Please fill all required fields.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        section: form.section.trim().toUpperCase(),
        academicYear: form.academicYear.trim(),
      };

      if (editingId) {
        await API.put(`/admin/classes/${editingId}`, payload);
        toast.success("Class updated successfully.");
      } else {
        await API.post("/admin/classes", payload);
        toast.success("Class created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);

      await loadClasses();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          `Unable to ${editingId ? "update" : "create"} class`
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item) => {
    const id = item._id;

    const action = item.isActive === false ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${item.name} - ${item.section}?`
    );

    if (!confirmed) return;

    try {
      setBusyId(id);

      const response = await API.patch(
        `/admin/classes/${id}/status`
      );

      toast.success(
        response.data?.message || `Class ${action}d successfully.`
      );

      await loadClasses();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update class status."
      );
    } finally {
      setBusyId("");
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

  const activeClasses = classes.filter(
    (item) => item.isActive !== false
  ).length;

  const totalStudents = classes.reduce(
    (total, item) =>
      total +
      Number(item.studentCount ?? item.students?.length ?? 0),
    0
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACADEMIC MANAGEMENT</span>
          <h1>Manage Classes</h1>
          <p>Create, update and manage academic classes.</p>
        </div>

        <button className="btn-primary" onClick={openCreateForm}>
          <Plus size={18} /> Add Class
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <span>Total Classes</span>
            <h2>{classes.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Power size={22} />
          </div>
          <div>
            <span>Active Classes</span>
            <h2>{activeClasses}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Users size={22} />
          </div>
          <div>
            <span>Enrolled Students</span>
            <h2>{totalStudents}</h2>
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

            <button
              className="btn-icon"
              onClick={loadClasses}
              disabled={loading}
              title="Refresh"
            >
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
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredClasses.length ? (
                  filteredClasses.map((item) => (
                    <tr key={item._id || item.id}>
                      <td>
                        <strong>{item.name || "—"}</strong>
                      </td>

                      <td>{item.section || "—"}</td>

                      <td>{item.academicYear || "—"}</td>

                      <td>
                        {item.studentCount ??
                          item.students?.length ??
                          0}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${
                            item.isActive === false
                              ? "inactive"
                              : "active"
                          }`}
                        >
                          {item.isActive === false
                            ? "Inactive"
                            : "Active"}
                        </span>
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
                            className="btn-secondary btn-small"
                            onClick={() => openEditForm(item)}
                            title="Edit class"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            className="btn-secondary btn-small"
                            disabled={busyId === item._id}
                            onClick={() => toggleStatus(item)}
                          >
                            <Power size={14} />
                            {busyId === item._id
                              ? "Please wait..."
                              : item.isActive === false
                              ? "Activate"
                              : "Deactivate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-state">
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
        <div className="modal-overlay" onClick={closeForm}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Class" : "Create Class"}
                </h2>

                <p>
                  {editingId
                    ? "Update academic class details."
                    : "Add a new academic class."}
                </p>
              </div>

              <button
                className="btn-icon"
                onClick={closeForm}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form-grid">
              <label>
                Class Name *
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. TYCS"
                />
              </label>

              <label>
                Section *
                <input
                  required
                  value={form.section}
                  onChange={(e) =>
                    setForm({ ...form, section: e.target.value })
                  }
                  placeholder="e.g. B4"
                />
              </label>

              <label>
                Academic Year *
                <input
                  required
                  value={form.academicYear}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      academicYear: e.target.value,
                    })
                  }
                  placeholder="e.g. 2026-2027"
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button className="btn-primary" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Class"
                    : "Create Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}