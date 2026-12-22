import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
    Bell,
    CheckCheck,
    Trash2,
    RefreshCw,
    Megaphone,
    ClipboardCheck,
    AlertTriangle,
    Settings,
    Info,
    CalendarCheck,
    ChevronLeft,
    ChevronRight,
    Filter,
    Inbox,
} from "lucide-react";

import api from "../../services/api";
import { connectSocket } from "../../services/socket";
import "./Notifications.css";

const icons = {
    announcement: Megaphone,
    attendance: CalendarCheck,
    shortage: AlertTriangle,
    correction: ClipboardCheck,
    system: Settings,
    general: Info,
};

const filters = [
    { label: "All", value: "all" },
    { label: "Unread", value: "unread" },
    { label: "Announcements", value: "announcement" },
    { label: "Attendance", value: "attendance" },
    { label: "Shortage", value: "shortage" },
    { label: "Correction", value: "correction" },
    { label: "System", value: "system" },
];

export default function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [filter, setFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const notifyUpdate = () => {
        window.dispatchEvent(
            new Event("notifications-updated")
        );
    };

    const fetchNotifications = useCallback(
        async (showLoader = true) => {
            try {
                if (showLoader) {
                    setLoading(true);
                } else {
                    setRefreshing(true);
                }

                const params = {
                    page,
                    limit: 10,
                };

                if (filter === "unread") {
                    params.unread = "true";
                } else if (filter !== "all") {
                    params.type = filter;
                }

                const { data } = await api.get(
                    "/notifications",
                    { params }
                );

                setNotifications(
                    Array.isArray(data?.notifications)
                        ? data.notifications
                        : []
                );

                setTotal(Number(data?.total) || 0);
                setUnreadCount(Number(data?.unreadCount) || 0);
                setPages(Math.max(Number(data?.pages) || 1, 1));

            } catch (error) {
                toast.error(
                    error.response?.data?.message ||
                    "Unable to load notifications"
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [page, filter]
    );

    // Initial load and filter/page changes.
    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    // Real-time notifications.
    useEffect(() => {
        const socket = connectSocket();

        if (!socket) return;

        const handleNewNotification = (notification) => {
            fetchNotifications(false);

            if (notification?.title) {
                toast.success(notification.title, {
                    icon: "🔔",
                    duration: 3000,
                });
            }
        };

        socket.on(
            "new_notification",
            handleNewNotification
        );

        return () => {
            socket.off(
                "new_notification",
                handleNewNotification
            );
        };
    }, [fetchNotifications]);

    const changeFilter = (value) => {
        setFilter(value);
        setPage(1);
    };

    // Mark individual notification as read.
    const markRead = async (id) => {
        try {
            await api.patch(`/notifications/${id}/read`);

            setNotifications((previous) =>
                previous.map((item) =>
                    item._id === id
                        ? { ...item, isRead: true }
                        : item
                )
            );

            setUnreadCount((previous) =>
                Math.max(0, previous - 1)
            );

            notifyUpdate();

            if (filter === "unread") {
                fetchNotifications(false);
            }

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Could not mark notification as read"
            );
        }
    };

    // Mark all notifications as read.
    const markAllRead = async () => {
        if (!unreadCount) return;

        try {
            await api.patch("/notifications/read-all");

            setNotifications((previous) =>
                previous.map((item) => ({
                    ...item,
                    isRead: true,
                }))
            );

            setUnreadCount(0);

            notifyUpdate();

            if (filter === "unread") {
                setNotifications([]);
                setTotal(0);
                setPages(1);
                setPage(1);
            }

            toast.success("All notifications marked as read");

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to update notifications"
            );
        }
    };

    // Delete notification.
    const deleteNotification = async (id) => {
        try {
            await api.delete(`/notifications/${id}`);

            const deleted = notifications.find(
                (item) => item._id === id
            );

            setNotifications((previous) =>
                previous.filter((item) => item._id !== id)
            );

            setTotal((previous) =>
                Math.max(0, previous - 1)
            );

            if (deleted && !deleted.isRead) {
                setUnreadCount((previous) =>
                    Math.max(0, previous - 1)
                );
            }

            notifyUpdate();

            toast.success("Notification deleted");

            if (notifications.length === 1 && page > 1) {
                setPage((previous) => previous - 1);
            } else {
                fetchNotifications(false);
            }

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to delete notification"
            );
        }
    };

    const formatDate = (date) => {
        if (!date) return "";

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) return "";

        return value.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <div className="notification-page">

            <div className="notification-header">
                <div>
                    <span className="notification-eyebrow">
                        STAY UPDATED
                    </span>

                    <h1>Notifications</h1>

                    <p>
                        All your important updates in one place.
                    </p>
                </div>

                <div className="notification-header-actions">
                    <button
                        className="notification-action-btn"
                        onClick={() => fetchNotifications(false)}
                        disabled={refreshing || loading}
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        className="notification-mark-all"
                        onClick={markAllRead}
                        disabled={!unreadCount || loading}
                    >
                        <CheckCheck size={17} />
                        Mark all read
                    </button>
                </div>
            </div>

            <div className="notification-stats">
                <div className="notification-stat-card">
                    <div className="notification-stat-icon">
                        <Bell size={21} />
                    </div>

                    <div>
                        <span>Total notifications</span>
                        <strong>{total}</strong>
                    </div>
                </div>

                <div className="notification-stat-card">
                    <div className="notification-stat-icon unread-icon">
                        <Inbox size={21} />
                    </div>

                    <div>
                        <span>Unread notifications</span>
                        <strong>{unreadCount}</strong>
                    </div>
                </div>
            </div>

            <div className="notification-content">

                <div className="notification-filter-header">
                    <div className="notification-filter-title">
                        <Filter size={18} />
                        <h2>Activity</h2>
                    </div>

                    <div className="notification-filter-list">
                        {filters.map((item) => (
                            <button
                                key={item.value}
                                className={
                                    filter === item.value
                                        ? "active"
                                        : ""
                                }
                                onClick={() => changeFilter(item.value)}
                            >
                                {item.label}

                                {item.value === "unread" &&
                                    unreadCount > 0 && (
                                        <span className="filter-count">
                                            {unreadCount}
                                        </span>
                                    )}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="notification-loading">
                        <div className="notification-spinner" />
                        <p>Loading notifications...</p>
                    </div>

                ) : notifications.length === 0 ? (
                    <div className="notification-empty">
                        <div className="notification-empty-icon">
                            <Bell size={30} />
                        </div>

                        <h3>You're all caught up!</h3>

                        <p>
                            No notifications found in this category.
                        </p>
                    </div>

                ) : (
                    <div className="notification-list">
                        {notifications.map((item) => {
                            const Icon = icons[item.type] || Info;

                            return (
                                <article
                                    key={item._id}
                                    className={`notification-item ${
                                        !item.isRead
                                            ? "notification-unread"
                                            : ""
                                    }`}
                                >
                                    <div
                                        className={`notification-item-icon ${
                                            item.type || "general"
                                        }`}
                                    >
                                        <Icon size={21} />
                                    </div>

                                    <div className="notification-item-content">
                                        <div className="notification-item-top">
                                            <h3>{item.title}</h3>

                                            {!item.isRead && (
                                                <span className="notification-unread-dot" />
                                            )}
                                        </div>

                                        <p>{item.message}</p>

                                        <div className="notification-item-meta">
                                            <span className="notification-type">
                                                {item.type || "general"}
                                            </span>

                                            <span>
                                                {formatDate(item.createdAt)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="notification-item-actions">
                                        {!item.isRead && (
                                            <button
                                                type="button"
                                                title="Mark as read"
                                                aria-label="Mark as read"
                                                onClick={() => markRead(item._id)}
                                            >
                                                <CheckCheck size={18} />
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            title="Delete notification"
                                            aria-label="Delete notification"
                                            className="notification-delete"
                                            onClick={() =>
                                                deleteNotification(item._id)
                                            }
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {!loading && pages > 1 && (
                    <div className="notification-pagination">
                        <span>
                            Page {page} of {pages}
                        </span>

                        <div>
                            <button
                                disabled={page <= 1}
                                onClick={() =>
                                    setPage((previous) => previous - 1)
                                }
                            >
                                <ChevronLeft size={18} />
                                Previous
                            </button>

                            <button
                                disabled={page >= pages}
                                onClick={() =>
                                    setPage((previous) => previous + 1)
                                }
                            >
                                Next
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}