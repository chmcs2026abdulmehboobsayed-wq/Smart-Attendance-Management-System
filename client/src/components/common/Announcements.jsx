import { useEffect, useMemo, useState } from "react";
import {
    Megaphone,
    RefreshCw,
    Search,
    CalendarDays,
    Pin,
    AlertTriangle
} from "lucide-react";

import toast from "react-hot-toast";
import API from "../../services/api";

export default function Announcements() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [priority, setPriority] = useState("all");

    const load = async () => {
        try {
            setLoading(true);

            const response = await API.get("/announcements");

            setItems(
                response.data?.announcements || []
            );

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to load announcements."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const text =
                `${item.title || ""} ${item.message || ""}`.toLowerCase();

            const matchesSearch = text.includes(
                search.toLowerCase()
            );

            const matchesPriority =
                priority === "all" ||
                (item.priority || "normal") === priority;

            return matchesSearch && matchesPriority;
        });
    }, [items, search, priority]);

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <span className="page-eyebrow">
                        CAMPUS UPDATES
                    </span>

                    <h1>Announcements</h1>

                    <p>
                        Important classroom and institutional updates.
                    </p>
                </div>

                <button
                    className="btn-secondary"
                    onClick={load}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="announcement-admin-toolbar">
                <div className="search-box">
                    <Search size={16} />

                    <input
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                        placeholder="Search announcements..."
                    />
                </div>

                <select
                    value={priority}
                    onChange={event =>
                        setPriority(event.target.value)
                    }
                >
                    <option value="all">All priorities</option>
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                    <option value="urgent">Urgent</option>
                </select>
            </div>

            {loading ? (
                <div className="loading-state">
                    Loading announcements...
                </div>
            ) : filteredItems.length === 0 ? (
                <div className="empty-state">
                    <Megaphone size={36} />
                    <h3>No announcements found</h3>
                    <p>New announcements will appear here.</p>
                </div>
            ) : (
                <div className="announcement-list">
                    {filteredItems.map(item => (
                        <article
                            className={`announcement-card ${item.isPinned ? "announcement-card-pinned" : ""}`}
                            key={item._id}
                        >
                            <div className="announcement-card-icon">
                                {item.priority === "urgent"
                                    ? <AlertTriangle size={21} />
                                    : <Megaphone size={21} />}
                            </div>

                            <div className="announcement-card-content">
                                <div className="announcement-card-heading">
                                    <h3>{item.title}</h3>

                                    {item.isPinned && (
                                        <span className="announcement-pinned">
                                            <Pin size={13} />
                                            Pinned
                                        </span>
                                    )}
                                </div>

                                <p>{item.message}</p>

                                <div className="announcement-meta">
                                    <span>
                                        <CalendarDays size={14} />

                                        {item.createdAt
                                            ? new Date(
                                                item.createdAt
                                            ).toLocaleString()
                                            : "Date unavailable"}
                                    </span>

                                    <span className={`announcement-priority ${item.priority || "normal"}`}>
                                        {(item.priority || "normal").toUpperCase()}
                                    </span>

                                    <span>
                                        {item.subjectId?.name || "Subject"}
                                    </span>

                                    <span>
                                        {item.classId?.name || ""}
                                        {item.classId?.section
                                            ? ` - ${item.classId.section}`
                                            : ""}
                                    </span>
                                </div>

                                {item.expiresAt && (
                                    <small className="announcement-expiry">
                                        Expires:{" "}
                                        {new Date(
                                            item.expiresAt
                                        ).toLocaleString()}
                                    </small>
                                )}

                                {item.createdBy?.name && (
                                    <small className="announcement-author">
                                        Published by {item.createdBy.name}
                                    </small>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}