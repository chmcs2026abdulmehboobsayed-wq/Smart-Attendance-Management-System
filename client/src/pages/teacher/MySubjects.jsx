import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BookOpen,
  Search,
  RefreshCw,
  ArrowUpRight,
  Hash,
  GraduationCap,
} from "lucide-react";
import API from "../../services/api";

export default function MySubjects() {
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadSubjects = async () => {
    setLoading(true);

    try {
      const response = await API.get("/teacher/subjects");
      setSubjects(response.data?.subjects || []);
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

  const filteredSubjects = subjects.filter((item) =>
    `${item.name || ""} ${item.code || ""} ${item.classId?.name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">TEACHING</span>
          <h1>My Subjects</h1>
          <p>Access your assigned subjects and class information.</p>
        </div>

        <button className="btn-secondary" onClick={loadSubjects}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <h2>Assigned Subjects ({subjects.length})</h2>

          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subjects..."
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading subjects...</div>
        ) : filteredSubjects.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={36} />
            <h3>No subjects found</h3>
            <p>Your assigned subjects will appear here.</p>
          </div>
        ) : (
          <div className="entity-grid">
            {filteredSubjects.map((subject) => (
              <div className="entity-card" key={subject._id}>
                <div className="entity-card-top">
                  <div className="entity-icon">
                    <BookOpen size={23} />
                  </div>
                  <ArrowUpRight size={18} />
                </div>

                <h3>{subject.name}</h3>

                <div className="entity-card-meta">
                  <Hash size={15} />
                  <span>{subject.code || "No code"}</span>
                </div>

                <div className="entity-card-meta">
                  <GraduationCap size={15} />
                  <span>
                    {subject.classId?.name || "Class unavailable"}
                    {subject.classId?.section
                      ? ` - ${subject.classId.section}`
                      : ""}
                  </span>
                </div>

                <p>{subject.description || "No description available."}</p>

                <button
                  className="btn-primary entity-card-button"
                  onClick={() =>
                    navigate(`/teacher/subjects/${subject._id}`)
                  }
                >
                  View Subject <ArrowUpRight size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}