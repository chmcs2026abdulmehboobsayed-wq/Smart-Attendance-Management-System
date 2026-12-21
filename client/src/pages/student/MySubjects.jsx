import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BookOpen,
  RefreshCw,
  Search,
  ArrowUpRight,
  GraduationCap,
} from "lucide-react";
import API from "../../services/api";

const getSubjects = (response) => {
  const data = response?.data?.data ?? response?.data;

  if (Array.isArray(data)) return data;
  return data?.subjects || data?.records || [];
};

export default function MySubjects() {
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadSubjects = async () => {
    setLoading(true);

    try {
      const response = await API.get("/student/subjects");
      setSubjects(getSubjects(response));
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load subjects"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const filteredSubjects = subjects.filter((item) => {
    const text = [
      item.name,
      item.code,
      item.description,
      item.teacher?.name,
      item.teacherName,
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
          <h1>My Subjects</h1>
          <p>Explore your enrolled subjects and learning material.</p>
        </div>

        <button className="btn-secondary" onClick={loadSubjects}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <BookOpen size={21} />
          </div>
          <div>
            <span>Enrolled Subjects</span>
            <h2>{loading ? "—" : subjects.length}</h2>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>Subject Directory</h2>
            <p>Subjects available in your account.</p>
          </div>

          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search subjects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading subjects...</div>
        ) : filteredSubjects.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={32} />
            <h3>No subjects found</h3>
            <p>Your enrolled subjects will appear here.</p>
          </div>
        ) : (
          <div className="entity-grid">
            {filteredSubjects.map((item) => (
              <article className="entity-card" key={item._id}>
                <div className="entity-card-top">
                  <div className="entity-icon">
                    <BookOpen size={23} />
                  </div>

                  <span className="status-badge active">Enrolled</span>
                </div>

                <h3>{item.name || "Subject"}</h3>

                <p>{item.code || "Subject code unavailable"}</p>

                <div className="entity-card-meta">
                  <span>
                    <GraduationCap size={15} />
                    {item.teacher?.name ||
                      item.teacherName ||
                      "Teacher not assigned"}
                  </span>
                </div>

                <button
                  className="entity-card-button"
                  onClick={() =>
                    navigate(`/student/subjects/${item._id}`)
                  }
                >
                  View Subject
                  <ArrowUpRight size={16} />
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}