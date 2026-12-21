import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Megaphone,
  RefreshCw,
  Search,
  CalendarDays,
  Bell,
} from "lucide-react";
import API from "../../services/api";

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await API.get("/announcements");
      const data = res.data?.data || res.data?.announcements || res.data;
      setAnnouncements(
        Array.isArray(data) ? data : data?.announcements || []
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load announcements");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const filtered = announcements.filter((item) =>
    `${item.title || ""} ${item.message || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">CAMPUS UPDATES</span>
          <h1>Announcements</h1>
          <p>Important updates and announcements from your institution.</p>
        </div>

        <button className="btn-secondary" onClick={loadAnnouncements}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <h2>Latest Announcements ({announcements.length})</h2>

          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search announcements..."
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Loading announcements...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Megaphone size={36} />
            <h3>No announcements found</h3>
            <p>New announcements will appear here.</p>
          </div>
        ) : (
          <div className="announcement-list">
            {filtered.map((item) => (
              <div className="announcement-card" key={item._id || item.id}>
                <div className="announcement-card-icon">
                  <Bell size={21} />
                </div>

                <div className="announcement-card-content">
                  <div className="announcement-card-heading">
                    <h3>{item.title || "Announcement"}</h3>
                  </div>

                  <p>{item.message || item.description || "No details available."}</p>

                  <div className="announcement-meta">
                    <span>
                      <CalendarDays size={14} />
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : "Date unavailable"}
                    </span>
                    {item.targetAudience && (
                      <span>{item.targetAudience}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}