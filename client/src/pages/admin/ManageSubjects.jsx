import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus, Search, RefreshCw, BookOpen, X, UserRound,
} from "lucide-react";
import API from "../../services/api";

const emptyForm = {
  name: "",
  code: "",
  description: "",
  classId: "",
};

const getList = (data, key) => {
  const value = data?.[key] || data?.data?.[key] || data?.data;
  return Array.isArray(value) ? value : [];
};

export default function ManageSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [assigningId, setAssigningId] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);

      const [subjectRes, teacherRes, classRes] = await Promise.all([
        API.get("/admin/subjects"),
        API.get("/admin/teachers"),
        API.get("/admin/classes"),
      ]);

      setSubjects(getList(subjectRes.data, "subjects"));
      setTeachers(getList(teacherRes.data, "teachers"));
      setClasses(getList(classRes.data, "classes"));
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load academic data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.code.trim() || !form.classId) {
      toast.error("Subject name, code and class are required.");
      return;
    }

    try {
      setSaving(true);

      // Backend requires classId.
      await API.post("/admin/subjects", {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        classId: form.classId,
      });

      toast.success("Subject created successfully.");

      setForm(emptyForm);
      setShowForm(false);
      await loadData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to create subject"
      );
    } finally {
      setSaving(false);
    }
  };

  const assignTeacher = async (subjectId) => {
    if (!selectedTeacher) {
      toast.error("Select a teacher first.");
      return;
    }

    try {
      await API.patch(`/admin/subjects/${subjectId}/assign-teacher`, {
        teacherId: selectedTeacher,
      });

      toast.success("Teacher assigned successfully.");
      setAssigningId(null);
      setSelectedTeacher("");
      await loadData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to assign teacher"
      );
    }
  };

  const filteredSubjects = subjects.filter(subject => {
    const query = search.toLowerCase();

    return (
      subject.name?.toLowerCase().includes(query) ||
      subject.code?.toLowerCase().includes(query) ||
      subject.description?.toLowerCase().includes(query) ||
      subject.classId?.name?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACADEMIC MANAGEMENT</span>
          <h1>Manage Subjects</h1>
          <p>Create class-wise subjects and assign teachers.</p>
        </div>

        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add Subject
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><BookOpen size={22} /></div>
          <div>
            <span>Total Subjects</span>
            <h2>{subjects.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><UserRound size={22} /></div>
          <div>
            <span>Assigned Teachers</span>
            <h2>{subjects.filter(s => s.teacherId).length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h3>Subject Directory</h3>
            <p>{filteredSubjects.length} subjects found</p>
          </div>

          <div className="toolbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search subject or class..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <button className="btn-icon" onClick={loadData}>
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading subjects...</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Code</th>
                  <th>Class</th>
                  <th>Teacher</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredSubjects.length ? (
                  filteredSubjects.map(subject => {
                    const id = subject._id || subject.id;

                    return (
                      <tr key={id}>
                        <td>
                          <strong>{subject.name}</strong>
                          <div className="table-subtext">
                            {subject.description || ""}
                          </div>
                        </td>

                        <td>{subject.code || "—"}</td>

                        <td>
                          {subject.classId?.name || "—"}
                          {subject.classId?.section
                            ? ` - ${subject.classId.section}`
                            : ""}
                        </td>

                        <td>
                          {subject.teacherId?.name || "Not assigned"}
                        </td>

                        <td>
                          {assigningId === id ? (
                            <div className="assign-control">
                              <select
                                value={selectedTeacher}
                                onChange={e => setSelectedTeacher(e.target.value)}
                              >
                                <option value="">Select teacher</option>

                                {teachers
                                  .filter(t => t.isActive !== false)
                                  .map(teacher => (
                                    <option
                                      key={teacher._id}
                                      value={teacher._id}
                                    >
                                      {teacher.name}
                                    </option>
                                  ))}
                              </select>

                              <button
                                className="btn-primary btn-small"
                                onClick={() => assignTeacher(id)}
                              >
                                Save
                              </button>

                              <button
                                className="btn-icon"
                                onClick={() => {
                                  setAssigningId(null);
                                  setSelectedTeacher("");
                                }}
                              >
                                <X size={16} />
                              </button>
                            </div>
                          ) : (
                            <button
                              className="btn-secondary btn-small"
                              onClick={() => {
                                setAssigningId(id);
                                setSelectedTeacher("");
                              }}
                            >
                              <UserRound size={15} />
                              Assign Teacher
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      No subjects found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={() => !saving && setShowForm(false)}
        >
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Create Subject</h2>
                <p>Select the class for this subject.</p>
              </div>

              <button
                className="btn-icon"
                disabled={saving}
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form-grid">
              <label>
                Subject Name *
                <input
                  required
                  value={form.name}
                  onChange={e => setForm({...form, name: e.target.value})}
                  placeholder="Artificial Intelligence"
                />
              </label>

              <label>
                Subject Code *
                <input
                  required
                  value={form.code}
                  onChange={e => setForm({...form, code: e.target.value})}
                  placeholder="CS601"
                />
              </label>

              <label>
                Assign Class *
                <select
                  required
                  value={form.classId}
                  onChange={e => setForm({...form, classId: e.target.value})}
                >
                  <option value="">Select class</option>

                  {classes
                    .filter(item => item.isActive !== false)
                    .map(item => (
                      <option key={item._id} value={item._id}>
                        {item.name} - {item.section} ({item.academicYear})
                      </option>
                    ))}
                </select>
              </label>

              <label>
                Description
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={e => setForm({...form, description: e.target.value})}
                  placeholder="Subject description"
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button className="btn-primary" disabled={saving}>
                  {saving ? "Creating..." : "Create Subject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}