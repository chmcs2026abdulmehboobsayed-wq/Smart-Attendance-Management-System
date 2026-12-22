import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus, Search, RefreshCw, Users, X, UserPlus,
} from "lucide-react";
import API from "../../services/api";

const departments = [
  "Computer Science",
  "Information Technology",
  "Computer Engineering",
  "AI&DS",
  "AI&ML",
  "Data Science",
  "Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
];

const emptyForm = {
  name: "",
  email: "",
  password: "",
  studentId: "",
  academicYear: "",
  department: "",
  classId: "",
};

const getList = (data, key) => {
  const value = data?.[key] || data?.data?.[key] || data?.data;
  return Array.isArray(value) ? value : [];
};

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    try {
      setLoading(true);

      const [studentRes, classRes] = await Promise.all([
        API.get("/admin/students"),
        API.get("/admin/classes"),
      ]);

      setStudents(getList(studentRes.data, "students"));
      setClasses(getList(classRes.data, "classes"));
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load student data"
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

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.studentId.trim() ||
      !form.academicYear ||
      !form.department
    ) {
      toast.error("Please complete all required fields.");
      return;
    }

    try {
      setSaving(true);

      const selectedClass = classes.find(
        (item) => String(item._id) === String(form.classId)
      );

      const academicYear =
        selectedClass?.academicYear || form.academicYear;

      const response = await API.post("/admin/students", {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        studentId: form.studentId.trim(),
        academicYear,
        department: form.department,
      });

      const createdStudent = response.data?.student;

      if (form.classId && createdStudent?.id) {
        try {
          await API.post("/admin/enrollments", {
            studentId: createdStudent.id,
            classId: form.classId,
          });

          toast.success("Student created and enrolled successfully.");
        } catch (enrollmentError) {
          toast.error(
            "Student created, but class enrollment failed: " +
            (enrollmentError.response?.data?.message ||
              "Try enrollment separately.")
          );
        }
      } else {
        toast.success("Student account created successfully.");
      }

      setForm(emptyForm);
      setShowForm(false);
      await loadData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to create student"
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (student) => {
    const id = student._id || student.id;

    if (!id) return;

    try {
      await API.patch(`/admin/users/${id}/status`);

      toast.success(
        student.isActive === false
          ? "Student activated."
          : "Student deactivated."
      );

      await loadData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update student status"
      );
    }
  };

  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();

    return (
      student.name?.toLowerCase().includes(query) ||
      student.email?.toLowerCase().includes(query) ||
      student.studentId?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ADMINISTRATION</span>
          <h1>Manage Students</h1>
          <p>Create student accounts and manage enrollment.</p>
        </div>

        <button
          className="btn-primary"
          onClick={() => setShowForm(true)}
        >
          <Plus size={18} /> Add Student
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Users size={22} /></div>
          <div>
            <span>Total Students</span>
            <h2>{students.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><UserPlus size={22} /></div>
          <div>
            <span>Active Accounts</span>
            <h2>{students.filter(s => s.isActive !== false).length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h3>Student Directory</h3>
            <p>{filteredStudents.length} students found</p>
          </div>

          <div className="toolbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search by name, ID or email..."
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
          <div className="loading-state">Loading students...</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.length ? (
                  filteredStudents.map(student => (
                    <tr key={student._id || student.id}>
                      <td>
                        <div className="user-cell">
                          <div className="user-avatar">
                            {student.name?.charAt(0)?.toUpperCase() || "S"}
                          </div>
                          <strong>{student.name}</strong>
                        </div>
                      </td>

                      <td>{student.studentId || "—"}</td>
                      <td>{student.email || "—"}</td>

                      <td>
                        <span className={`status-badge ${
                          student.isActive === false ? "inactive" : "active"
                        }`}>
                          {student.isActive === false ? "Inactive" : "Active"}
                        </span>
                      </td>

                      <td>
                        <button
                          className="btn-secondary btn-small"
                          onClick={() => toggleStatus(student)}
                        >
                          {student.isActive === false ? "Activate" : "Deactivate"}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      No students found.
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
                <h2>Add Student</h2>
                <p>Create an account and optionally assign a class.</p>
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
                Full Name *
                <input
                  required
                  value={form.name}
                  onChange={e => setForm({...form, name: e.target.value})}
                />
              </label>

              <label>
                Email *
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e => setForm({...form, email: e.target.value})}
                />
              </label>

              <label>
                Password *
                <input
                  required
                  minLength="6"
                  type="password"
                  value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})}
                />
              </label>

              <label>
                Student ID / Roll Number *
                <input
                  required
                  value={form.studentId}
                  onChange={e => setForm({...form, studentId: e.target.value})}
                />
              </label>

              <label>
                Academic Year *
                <select
                  required
                  value={form.academicYear}
                  onChange={e =>
                    setForm({...form, academicYear: e.target.value})
                  }
                >
                  <option value="">Select Academic Year</option>
                  <option value="FY">FY</option>
                  <option value="SY">SY</option>
                  <option value="TY">TY</option>
                  <option value="FINAL">FINAL</option>
                </select>
              </label>

              <label>
                Department *
                <select
                  required
                  value={form.department}
                  onChange={e =>
                    setForm({...form, department: e.target.value})
                  }
                >
                  <option value="">Select Department</option>

                  {departments.map(department => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Assign Class (Optional)
                <select
                  value={form.classId}
                  onChange={e => {
                    const classId = e.target.value;

                    const selectedClass = classes.find(
                      item => String(item._id) === String(classId)
                    );

                    setForm(prev => ({
                      ...prev,
                      classId,
                      academicYear:
                        selectedClass?.academicYear ||
                        prev.academicYear,
                    }));
                  }}
                >
                  <option value="">Create without class assignment</option>

                  {classes.map(item => (
                    <option key={item._id} value={item._id}>
                      {item.name} - {item.section} ({item.academicYear})
                    </option>
                  ))}
                </select>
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
                  <UserPlus size={17} />
                  {saving ? "Creating..." : "Create Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}