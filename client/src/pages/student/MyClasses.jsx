import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  GraduationCap,
  RefreshCw,
  Search,
  Users,
  BookOpen,
} from "lucide-react";
import API from "../../services/api";

export default function MyClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadClasses = async () => {
    setLoading(true);

    try {
      const response = await API.get("/student/classes");
      const enrollments = response.data?.classes || [];

      // Backend returns Enrollment records with populated classId.
      const assignedClasses = enrollments
        .filter(
          (enrollment) =>
            enrollment.status === "active" && enrollment.classId
        )
        .map((enrollment) => ({
          ...enrollment.classId,
          enrollmentId: enrollment._id,
          enrolledAt: enrollment.enrolledAt,
          enrollmentStatus: enrollment.status,
        }));

      setClasses(assignedClasses);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load classes"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const filteredClasses = classes.filter((item) => {
    const text = [
      item.name,
      item.section,
      item.academicYear,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return text.includes(search.toLowerCase());
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">MY ACADEMICS</span>
          <h1>My Classes</h1>
          <p>View the academic classes assigned to your account.</p>
        </div>

        <button className="btn-secondary" onClick={loadClasses}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <GraduationCap size={21} />
          </div>

          <div>
            <span>Assigned Classes</span>
            <h2>{loading ? "—" : classes.length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Class Directory</h2>
            <p>Your active class enrollments.</p>
          </div>

          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search classes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading classes...</div>
        ) : filteredClasses.length === 0 ? (
          <div className="empty-state">
            <GraduationCap size={32} />
            <h3>
              {classes.length === 0
                ? "No class assigned yet"
                : "No matching classes"}
            </h3>
            <p>
              {classes.length === 0
                ? "Contact your administrator to get enrolled in a class."
                : "Try searching with another class name or section."}
            </p>
          </div>
        ) : (
          <div className="entity-grid">
            {filteredClasses.map((item) => (
              <article className="entity-card" key={item.enrollmentId}>
                <div className="entity-card-top">
                  <div className="entity-icon">
                    <GraduationCap size={23} />
                  </div>

                  <span className="status-badge active">
                    Enrolled
                  </span>
                </div>

                <h3>{item.name || "Class"}</h3>

                <p>
                  {item.section
                    ? `Section ${item.section}`
                    : "Section not specified"}
                </p>

                <div className="entity-card-meta">
                  <span>
                    <Users size={15} />
                    Academic class
                  </span>
                  <span>{item.academicYear || "Academic year unavailable"}</span>
                </div>

                <div className="entity-card-meta">
                  <span>
                    <BookOpen size={15} />
                    Enrolled
                  </span>
                  <span>
                    {item.enrolledAt
                      ? new Date(item.enrolledAt).toLocaleDateString()
                      : "—"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}