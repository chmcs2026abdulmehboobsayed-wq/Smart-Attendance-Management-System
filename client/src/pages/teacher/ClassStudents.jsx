import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Users,
  Search,
  RefreshCw,
  Mail,
  Hash,
  GraduationCap,
} from "lucide-react";
import API from "../../services/api";

export default function ClassStudents() {
  const { classId, id } = useParams();
  const navigate = useNavigate();
  const currentId = classId || id;

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadStudents = async () => {
    if (!currentId) return;

    setLoading(true);

    try {
      const response = await API.get(
        `/teacher/classes/${currentId}/students`
      );

      setStudents(response.data?.students || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load students"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [currentId]);

  const filteredStudents = useMemo(() => {
    return students.filter((student) =>
      `${student.name || ""} ${student.email || ""} ${student.studentId || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [students, search]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CLASS MANAGEMENT</span>
          <h1>Class Students</h1>
          <p>View and search students enrolled in this class.</p>
        </div>

        <div className="toolbar-actions">
          <button className="btn-secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back
          </button>

          <button className="btn-secondary" onClick={loadStudents}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Users /></div>
          <div>
            <span>Total Students</span>
            <h2>{students.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon"><GraduationCap /></div>
          <div>
            <span>Matching Students</span>
            <h2>{filteredStudents.length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <h2>Student List</h2>

          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or student ID..."
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading students...</div>
        ) : filteredStudents.length === 0 ? (
          <div className="empty-state">
            <Users size={36} />
            <h3>No students found</h3>
            <p>Students enrolled in this class will appear here.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar">
                          {(student.name || "S").charAt(0).toUpperCase()}
                        </div>
                        <strong>{student.name || "Student"}</strong>
                      </div>
                    </td>

                    <td>
                      <Hash size={14} style={{ verticalAlign: "middle" }} />{" "}
                      {student.studentId || "—"}
                    </td>

                    <td>
                      <Mail size={14} style={{ verticalAlign: "middle" }} />{" "}
                      {student.email || "—"}
                    </td>

                    <td>
                      <span className="status-badge active">Enrolled</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}