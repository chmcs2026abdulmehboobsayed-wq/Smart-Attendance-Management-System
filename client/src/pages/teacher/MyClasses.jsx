import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  GraduationCap,
  Search,
  RefreshCw,
  Users,
  ArrowUpRight,
} from "lucide-react";
import API from "../../services/api";

export default function MyClasses() {
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [studentCounts, setStudentCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadClasses = async () => {
    setLoading(true);

    try {
      const response = await API.get("/teacher/classes");
      const classList = response.data?.classes || [];

      setClasses(classList);

      const countResults = await Promise.allSettled(
        classList.map((item) =>
          API.get(`/teacher/classes/${item._id}/students`)
        )
      );

      const counts = {};

      countResults.forEach((result, index) => {
        if (result.status === "fulfilled") {
          counts[classList[index]._id] =
            result.value.data?.count ??
            result.value.data?.students?.length ??
            0;
        }
      });

      setStudentCounts(counts);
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

  const filteredClasses = classes.filter((item) =>
    `${item.name || ""} ${item.section || ""} ${item.academicYear || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">TEACHING</span>
          <h1>My Classes</h1>
          <p>View your assigned classes and their students.</p>
        </div>

        <button className="btn-secondary" onClick={loadClasses}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <h2>Assigned Classes ({classes.length})</h2>

          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search classes..."
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading classes...</div>
        ) : filteredClasses.length === 0 ? (
          <div className="empty-state">
            <GraduationCap size={36} />
            <h3>No classes found</h3>
            <p>Classes assigned to you will appear here.</p>
          </div>
        ) : (
          <div className="entity-grid">
            {filteredClasses.map((item) => (
              <div className="entity-card" key={item._id}>
                <div className="entity-card-top">
                  <div className="entity-icon">
                    <GraduationCap size={23} />
                  </div>
                  <span className="status-badge active">Assigned</span>
                </div>

                <h3>{item.name}</h3>
                <p>Section: {item.section || "—"}</p>

                <div className="entity-card-meta">
                  <Users size={15} />
                  <span>
                    {studentCounts[item._id] ?? "—"} Enrolled Students
                  </span>
                </div>

                <div className="entity-card-meta">
                  <span>Academic Year</span>
                  <span>{item.academicYear || "—"}</span>
                </div>

                <button
                  className="btn-primary entity-card-button"
                  onClick={() =>
                    navigate(`/teacher/classes/${item._id}/students`)
                  }
                >
                  View Students <ArrowUpRight size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}