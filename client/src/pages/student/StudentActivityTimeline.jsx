import { useEffect, useMemo, useState } from "react";
import {
    Activity,
    Bell,
    BookOpen,
    CalendarCheck,
    CheckCircle,
    ClipboardCheck,
    Clock,
    Megaphone,
    RefreshCw,
    Search,
    ShieldCheck,
    XCircle
} from "lucide-react";

import toast from "react-hot-toast";
import API from "../../services/api";

import "./StudentActivityTimeline.css";

const filters = [
    "all",
    "attendance",
    "correction",
    "notification",
    "announcement"
];

const getActivityIcon = (type, status) => {
    if (type === "attendance") {
        return status === "absent"
            ? XCircle
            : CalendarCheck;
    }

    if (type === "correction_review") {
        return status === "approved"
            ? CheckCircle
            : XCircle;
    }

    if (type === "correction") {
        return ClipboardCheck;
    }

    if (type === "announcement") {
        return Megaphone;
    }

    if (type === "notification") {
        return Bell;
    }

    return Activity;
};

const getStatusClass = status => {
    const allowed = [
        "present",
        "late",
        "partial",
        "absent",
        "pending",
        "approved",
        "rejected",
        "unread",
        "read",
        "important",
        "urgent",
        "normal"
    ];

    return allowed.includes(status) ? status : "default";
};

const formatDate = date => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Date unavailable";
    }

    return parsed.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const groupByDate = activities => {
    const groups = {};

    activities.forEach(activity => {
        const date = new Date(activity.date);

        if (Number.isNaN(date.getTime())) return;

        const key = date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });

        if (!groups[key]) groups[key] = [];

        groups[key].push(activity);
    });

    return Object.entries(groups);
};

export default function StudentActivityTimeline() {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");

    const loadTimeline = async () => {
        try {
            setLoading(true);

            const response = await API.get("/student/timeline");

            setActivities(response.data?.timeline || []);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to load activity timeline."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTimeline();
    }, []);

    const filteredActivities = useMemo(() => {
        return activities.filter(activity => {
            const matchesFilter =
                filter === "all" ||
                activity.type === filter ||
                (filter === "correction" &&
                    activity.type === "correction_review");

            const searchText = search.toLowerCase();

            const matchesSearch =
                !searchText ||
                activity.title?.toLowerCase().includes(searchText) ||
                activity.description?.toLowerCase().includes(searchText) ||
                activity.subject?.toLowerCase().includes(searchText);

            return matchesFilter && matchesSearch;
        });
    }, [activities, filter, search]);

    const groupedActivities = useMemo(
        () => groupByDate(filteredActivities),
        [filteredActivities]
    );

    const counts = useMemo(() => ({
        attendance: activities.filter(
            item => item.type === "attendance"
        ).length,

        corrections: activities.filter(
            item =>
                item.type === "correction" ||
                item.type === "correction_review"
        ).length,

        announcements: activities.filter(
            item => item.type === "announcement"
        ).length,

        notifications: activities.filter(
            item => item.type === "notification"
        ).length
    }), [activities]);

    if (loading) {
        return (
            <div className="page-container">
                <div className="loading-state">
                    Loading your activity timeline...
                </div>
            </div>
        );
    }

    return (
        <div className="page-container student-timeline">

            <div className="page-header">
                <div>
                    <span className="page-eyebrow">
                        YOUR ACTIVITY
                    </span>

                    <h1>Activity Timeline</h1>

                    <p>
                        Track your attendance, corrections,
                        announcements and notifications.
                    </p>
                </div>

                <button
                    className="btn-secondary"
                    onClick={loadTimeline}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            <div className="timeline-summary">

                <div className="timeline-summary-card">
                    <CalendarCheck size={22} />
                    <div>
                        <strong>{counts.attendance}</strong>
                        <span>Attendance Events</span>
                    </div>
                </div>

                <div className="timeline-summary-card">
                    <ClipboardCheck size={22} />
                    <div>
                        <strong>{counts.corrections}</strong>
                        <span>Correction Events</span>
                    </div>
                </div>

                <div className="timeline-summary-card">
                    <Megaphone size={22} />
                    <div>
                        <strong>{counts.announcements}</strong>
                        <span>Announcements</span>
                    </div>
                </div>

                <div className="timeline-summary-card">
                    <Bell size={22} />
                    <div>
                        <strong>{counts.notifications}</strong>
                        <span>Notifications</span>
                    </div>
                </div>

            </div>

            <div className="timeline-toolbar">

                <div className="timeline-search">
                    <Search size={17} />

                    <input
                        type="text"
                        placeholder="Search activities..."
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />
                </div>

                <div className="timeline-filters">
                    {filters.map(item => (
                        <button
                            key={item}
                            className={
                                filter === item
                                    ? "timeline-filter active"
                                    : "timeline-filter"
                            }
                            onClick={() => setFilter(item)}
                        >
                            {item === "all"
                                ? "All"
                                : item.charAt(0).toUpperCase() +
                                  item.slice(1)}
                        </button>
                    ))}
                </div>

            </div>

            {filteredActivities.length === 0 ? (
                <div className="timeline-empty">
                    <Activity size={42} />

                    <h2>No activities found</h2>

                    <p>
                        Your activities will appear here when
                        attendance, announcements or other events
                        are recorded.
                    </p>
                </div>
            ) : (
                <div className="timeline-container">

                    {groupedActivities.map(([date, items]) => (
                        <section
                            className="timeline-date-group"
                            key={date}
                        >
                            <div className="timeline-date-heading">
                                <Clock size={16} />
                                <h2>{date}</h2>
                                <span>{items.length} events</span>
                            </div>

                            <div className="timeline-events">
                                {items.map(activity => {
                                    const Icon = getActivityIcon(
                                        activity.type,
                                        activity.status
                                    );

                                    return (
                                        <article
                                            className="timeline-event"
                                            key={activity.id}
                                        >
                                            <div className={`timeline-event-icon ${activity.type}`}>
                                                <Icon size={19} />
                                            </div>

                                            <div className="timeline-event-content">

                                                <div className="timeline-event-top">
                                                    <h3>{activity.title}</h3>

                                                    <time>
                                                        {new Date(
                                                            activity.date
                                                        ).toLocaleTimeString(
                                                            "en-IN",
                                                            {
                                                                hour: "2-digit",
                                                                minute: "2-digit"
                                                            }
                                                        )}
                                                    </time>
                                                </div>

                                                <p>
                                                    {activity.description}
                                                </p>

                                                <div className="timeline-event-meta">

                                                    {activity.subject && (
                                                        <span>
                                                            <BookOpen size={13} />
                                                            {activity.subject}
                                                        </span>
                                                    )}

                                                    {activity.status && (
                                                        <span
                                                            className={`timeline-status ${getStatusClass(activity.status)}`}
                                                        >
                                                            {activity.status.replace(
                                                                "_",
                                                                " "
                                                            )}
                                                        </span>
                                                    )}

                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </section>
                    ))}

                </div>
            )}

            <div className="timeline-footer-note">
                <ShieldCheck size={17} />

                <span>
                    Your timeline displays the latest recorded
                    activities available in SENTINEL.
                </span>
            </div>

        </div>
    );
}