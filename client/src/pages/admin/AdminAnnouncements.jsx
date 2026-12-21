import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
    Megaphone,
    Plus,
    RefreshCw,
    Trash2,
    X,
    CalendarDays,
    Pin,
    Pencil,
    Search
} from "lucide-react";

import API from "../../services/api";

const initialForm = {
    title: "",
    message: "",
    subjectId: "",
    priority: "normal",
    expiresAt: "",
    isPinned: false
};

export default function AdminAnnouncements() {
    const [announcements, setAnnouncements] = useState([]);
    const [subjects, setSubjects] = useState([]);

    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("all");

    const [form, setForm] = useState(initialForm);

    const loadData = async () => {
        try {
            setLoading(true);

            const [announcementRes, subjectRes] =
                await Promise.all([
                    API.get("/announcements"),
                    API.get("/admin/subjects")
                ]);

            setAnnouncements(
                announcementRes.data?.announcements || []
            );

            setSubjects(
                subjectRes.data?.subjects || []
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
        loadData();
    }, []);

    const filteredAnnouncements = useMemo(() => {
        return announcements.filter(item => {
            const matchesSearch =
                `${item.title} ${item.message}`
                    .toLowerCase()
                    .includes(search.toLowerCase());

            const matchesPriority =
                priorityFilter === "all" ||
                item.priority === priorityFilter;

            return matchesSearch && matchesPriority;
        });
    }, [announcements, search, priorityFilter]);

    const openCreateForm = () => {
        setEditingId(null);
        setForm(initialForm);
        setShowForm(true);
    };

    const openEditForm = item => {
        setEditingId(item._id);

        setForm({
            title: item.title || "",
            message: item.message || "",
            subjectId: item.subjectId?._id || "",
            priority: item.priority || "normal",
            expiresAt: item.expiresAt
                ? new Date(item.expiresAt)
                    .toISOString()
                    .slice(0, 16)
                : "",
            isPinned: Boolean(item.isPinned)
        });

        setShowForm(true);
    };

    const handleSubmit = async event => {
        event.preventDefault();

        if (
            !form.title.trim() ||
            !form.message.trim() ||
            (!editingId && !form.subjectId)
        ) {
            toast.error("Complete all required fields.");
            return;
        }

        try {
            setSubmitting(true);

            const payload = {
                title: form.title.trim(),
                message: form.message.trim(),
                priority: form.priority,
                isPinned: form.isPinned,
                expiresAt: form.expiresAt || null
            };

            if (editingId) {
                await API.patch(
                    `/announcements/${editingId}`,
                    payload
                );

                toast.success("Announcement updated.");
            } else {
                await API.post("/announcements", {
                    ...payload,
                    subjectId: form.subjectId
                });

                toast.success("Announcement published.");
            }

            setShowForm(false);
            setEditingId(null);
            setForm(initialForm);

            await loadData();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to save announcement."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const togglePin = async item => {
        try {
            await API.patch(`/announcements/${item._id}`, {
                isPinned: !item.isPinned
            });

            toast.success(
                item.isPinned
                    ? "Announcement unpinned."
                    : "Announcement pinned."
            );

            await loadData();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to update announcement."
            );
        }
    };

    const deleteAnnouncement = async id => {
        if (!window.confirm("Delete this announcement?")) {
            return;
        }

        try {
            await API.delete(`/announcements/${id}`);

            setAnnouncements(previous =>
                previous.filter(item => item._id !== id)
            );

            toast.success("Announcement deleted.");

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to delete announcement."
            );
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <span className="page-eyebrow">
                        COMMUNICATION CENTER
                    </span>

                    <h1>Announcements</h1>

                    <p>
                        Publish and manage classroom updates.
                    </p>
                </div>

                <div className="toolbar-actions">
                    <button
                        className="btn-secondary"
                        onClick={loadData}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        className="btn-primary"
                        onClick={openCreateForm}
                    >
                        <Plus size={17} />
                        New Announcement
                    </button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">
                        <Megaphone size={21} />
                    </div>

                    <div>
                        <span>Total Announcements</span>
                        <h2>{announcements.length}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <Pin size={21} />
                    </div>

                    <div>
                        <span>Pinned</span>
                        <h2>
                            {
                                announcements.filter(
                                    item => item.isPinned
                                ).length
                            }
                        </h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <Megaphone size={21} />
                    </div>

                    <div>
                        <span>Urgent</span>
                        <h2>
                            {
                                announcements.filter(
                                    item => item.priority === "urgent"
                                ).length
                            }
                        </h2>
                    </div>
                </div>
            </div>

            <div className="content-card">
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
                        value={priorityFilter}
                        onChange={event =>
                            setPriorityFilter(event.target.value)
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
                ) : filteredAnnouncements.length === 0 ? (
                    <div className="empty-state">
                        <Megaphone size={32} />
                        <h3>No announcements found</h3>
                        <p>Create an announcement or change your filters.</p>
                    </div>
                ) : (
                    <div className="announcement-list">
                        {filteredAnnouncements.map(item => (
                            <article
                                className="announcement-card"
                                key={item._id}
                            >
                                <div className="announcement-card-icon">
                                    <Megaphone size={20} />
                                </div>

                                <div className="announcement-card-content">
                                    <div className="announcement-card-heading">
                                        <h3>{item.title}</h3>

                                        <div className="announcement-actions">
                                            <button
                                                className="btn-icon"
                                                title={
                                                    item.isPinned
                                                        ? "Unpin"
                                                        : "Pin"
                                                }
                                                onClick={() =>
                                                    togglePin(item)
                                                }
                                            >
                                                <Pin size={16} />
                                            </button>

                                            <button
                                                className="btn-icon"
                                                title="Edit"
                                                onClick={() =>
                                                    openEditForm(item)
                                                }
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                className="btn-icon danger"
                                                title="Delete"
                                                onClick={() =>
                                                    deleteAnnouncement(item._id)
                                                }
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    <p>{item.message}</p>

                                    <div className="announcement-meta">
                                        <span>
                                            <CalendarDays size={14} />
                                            {item.createdAt
                                                ? new Date(
                                                    item.createdAt
                                                ).toLocaleDateString()
                                                : "Date unavailable"}
                                        </span>

                                        <span className={`announcement-priority ${item.priority || "normal"}`}>
                                            {(item.priority || "normal").toUpperCase()}
                                        </span>

                                        {item.isPinned && (
                                            <span className="announcement-pinned">
                                                <Pin size={13} />
                                                Pinned
                                            </span>
                                        )}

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
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {showForm && (
                <div
                    className="modal-overlay"
                    onClick={event => {
                        if (event.target === event.currentTarget) {
                            setShowForm(false);
                        }
                    }}
                >
                    <div className="modal-card">
                        <div className="modal-header">
                            <div>
                                <h2>
                                    {editingId
                                        ? "Edit Announcement"
                                        : "New Announcement"}
                                </h2>

                                <p>
                                    Manage the announcement details.
                                </p>
                            </div>

                            <button
                                className="btn-icon"
                                onClick={() => setShowForm(false)}
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Announcement Title *</label>

                                <input
                                    maxLength={120}
                                    value={form.title}
                                    onChange={event =>
                                        setForm({
                                            ...form,
                                            title: event.target.value
                                        })
                                    }
                                    required
                                />
                            </div>

                            {!editingId && (
                                <div className="form-group">
                                    <label>Subject *</label>

                                    <select
                                        value={form.subjectId}
                                        onChange={event =>
                                            setForm({
                                                ...form,
                                                subjectId: event.target.value
                                            })
                                        }
                                        required
                                    >
                                        <option value="">
                                            Select subject
                                        </option>

                                        {subjects.map(subject => (
                                            <option
                                                key={subject._id}
                                                value={subject._id}
                                            >
                                                {subject.name} ({subject.code})
                                                {" — "}
                                                {subject.classId?.name || "Class"}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="form-group">
                                <label>Message *</label>

                                <textarea
                                    rows="5"
                                    maxLength={2000}
                                    value={form.message}
                                    onChange={event =>
                                        setForm({
                                            ...form,
                                            message: event.target.value
                                        })
                                    }
                                    required
                                />

                                <small>
                                    {form.message.length}/2000 characters
                                </small>
                            </div>

                            <div className="form-group">
                                <label>Priority</label>

                                <select
                                    value={form.priority}
                                    onChange={event =>
                                        setForm({
                                            ...form,
                                            priority: event.target.value
                                        })
                                    }
                                >
                                    <option value="normal">Normal</option>
                                    <option value="important">Important</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Expiry Date (Optional)</label>

                                <input
                                    type="datetime-local"
                                    value={form.expiresAt}
                                    min={new Date(
                                        Date.now() -
                                        new Date().getTimezoneOffset() * 60000
                                    ).toISOString().slice(0, 16)}
                                    onChange={event =>
                                        setForm({
                                            ...form,
                                            expiresAt: event.target.value
                                        })
                                    }
                                />
                            </div>

                            <label className="announcement-pin-option">
                                <input
                                    type="checkbox"
                                    checked={form.isPinned}
                                    onChange={event =>
                                        setForm({
                                            ...form,
                                            isPinned: event.target.checked
                                        })
                                    }
                                />

                                Pin this announcement
                            </label>

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => setShowForm(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={submitting}
                                >
                                    <Megaphone size={16} />

                                    {submitting
                                        ? "Saving..."
                                        : editingId
                                            ? "Save Changes"
                                            : "Publish"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}