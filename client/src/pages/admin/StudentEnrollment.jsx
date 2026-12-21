import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  UserPlus,
  RefreshCw,
  Search,
  GraduationCap,
  Users,
} from "lucide-react";
import API from "../../services/api";

export default function StudentEnrollment() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [form, setForm] = useState({ studentId: "", classId: "" });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);

    try {
      const [studentRes, classRes, enrollmentRes] = await Promise.all([
        API.get("/admin/students"),
        API.get("/admin/classes"),
        API.get("/admin/enrollments"),
      ]);

      setStudents(studentRes.data?.students || []);
      setClasses(classRes.data?.classes || []);
      setEnrollments(enrollmentRes.data?.enrollments || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load enrollment data"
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

    if (!form.studentId || !form.classId) {
      toast.error("Select a student and class");
      return;
    }

    setSubmitting(true);

    try {
      await API.post("/admin/enrollments", {
        studentId: form.studentId,
        classId: form.classId,
      });

      toast.success("Student enrolled successfully");
      setForm({ studentId: "", classId: "" });
      await loadData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Enrollment failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStudent = (item) => {
    const student = item.studentId;

    if (student && typeof student === "object") {
      return student;
    }

    return students.find((s) => s._id === student) || {};
  };

  const getClass = (item) => {
    const classData = item.classId;

    if (classData && typeof classData === "object") {
      return classData;
    }

    return classes.find((c) => c._id === classData) || {};
  };

  const filteredEnrollments = enrollments.filter((item) => {
    const student = getStudent(item);
    const classData = getClass(item);
    const query = search.toLowerCase();

    return (
      String(student.name || "").toLowerCase().includes(query) ||
      String(student.email || "").toLowerCase().includes(query) ||
      String(student.studentId || "").toLowerCase().includes(query) ||
      String(classData.name || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ADMINISTRATION</span>
          <h1>Student Enrollment</h1>
          <p>Enroll students into their academic classes.</p>
        </div>

        <button className="btn-secondary" onClick={loadData}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Users size={21} /></div>
          <div><span>Total Students</span><h2>{students.length}</h2></div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><GraduationCap size={21} /></div>
          <div><span>Total Classes</span><h2>{classes.length}</h2></div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><UserPlus size={21} /></div>
          <div><span>Enrollments</span><h2>{enrollments.length}</h2></div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>New Enrollment</h2>
            <p>Choose a student and assign their class.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Select Student *</label>
              <select
                value={form.studentId}
                onChange={(e) =>
                  setForm({ ...form, studentId: e.target.value })
                }
                required
              >
                <option value="">Choose student</option>
                {students.map((student) => (
                  <option key={student._id} value={student._id}>
                    {student.name} — {student.studentId || student.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Select Class *</label>
              <select
                value={form.classId}
                onChange={(e) =>
                  setForm({ ...form, classId: e.target.value })
                }
                required
              >
                <option value="">Choose class</option>
                {classes.map((classItem) => (
                  <option key={classItem._id} value={classItem._id}>
                    {classItem.name}
                    {classItem.section ? ` - ${classItem.section}` : ""}
                    {classItem.academicYear
                      ? ` (${classItem.academicYear})`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setForm({ studentId: "", classId: "" })}
            >
              Clear
            </button>

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
            >
              <UserPlus size={16} />
              {submitting ? "Enrolling..." : "Enroll Student"}
            </button>
          </div>
        </form>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Enrollment Records</h2>
            <p>Registered students and their assigned classes.</p>
          </div>

          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search student or class..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading enrollments...</div>
        ) : filteredEnrollments.length === 0 ? (
          <div className="empty-state">
            <GraduationCap size={32} />
            <h3>No enrollments found</h3>
            <p>Enrollment records will appear here.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Email</th>
                  <th>Class</th>
                  <th>Section</th>
                  <th>Status</th>
                  <th>Enrolled On</th>
                </tr>
              </thead>

              <tbody>
                {filteredEnrollments.map((item) => {
                  const student = getStudent(item);
                  const classData = getClass(item);

                  return (
                    <tr key={item._id}>
                      <td>{student.name || "Unknown Student"}</td>
                      <td>{student.studentId || "—"}</td>
                      <td>{student.email || "—"}</td>
                      <td>{classData.name || "Unknown Class"}</td>
                      <td>{classData.section || "—"}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            item.status === "active" ? "active" : "inactive"
                          }`}
                        >
                          {item.status || "unknown"}
                        </span>
                      </td>
                      <td>
                        {item.enrolledAt
                          ? new Date(item.enrolledAt).toLocaleDateString()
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
    </div>
  );
}