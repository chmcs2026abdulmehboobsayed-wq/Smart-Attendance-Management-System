import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";

import api from "../../services/api";
import { connectSocket } from "../../services/socket";

import "../../styles/notification-bell.css";

export default function NotificationBell({ path }) {
    const navigate = useNavigate();

    const [unreadCount, setUnreadCount] = useState(0);

    const loadUnreadCount = useCallback(async () => {
        try {
            const response = await api.get("/notifications");

            const count = response.data?.unreadCount;

            if (typeof count === "number") {
                setUnreadCount(count);
                return;
            }

            const notifications =
                response.data?.notifications || [];

            setUnreadCount(
                notifications.filter(item => !item.isRead).length
            );

        } catch (error) {
            console.error(
                "Notification count error:",
                error.message
            );
        }
    }, []);

    useEffect(() => {
        loadUnreadCount();

        const interval = setInterval(
            loadUnreadCount,
            30000
        );

        const socket = connectSocket();

        const handleNewNotification = () => {
            setUnreadCount(previous => previous + 1);
        };

        socket?.on(
            "new_notification",
            handleNewNotification
        );

        const handleFocus = () => {
            loadUnreadCount();
        };

        window.addEventListener("focus", handleFocus);

        return () => {
            clearInterval(interval);

            socket?.off(
                "new_notification",
                handleNewNotification
            );

            window.removeEventListener(
                "focus",
                handleFocus
            );
        };
    }, [loadUnreadCount]);

    const openNotifications = () => {
        if (path) {
            navigate(path);
            return;
        }

        let role = "";

        try {
            const user = JSON.parse(
                localStorage.getItem("user") || "{}"
            );

            role = user.role?.toLowerCase() || "";
        } catch {
            role = "";
        }

        const routes = {
            admin: "/admin/notifications",
            teacher: "/teacher/notifications",
            student: "/student/notifications"
        };

        navigate(routes[role] || "/login");
    };

    return (
        <button
            type="button"
            className="notification-bell"
            onClick={openNotifications}
            aria-label={`Notifications, ${unreadCount} unread`}
        >
            <Bell size={21} />

            {unreadCount > 0 && (
                <span className="notification-bell-count">
                    {unreadCount > 99
                        ? "99+"
                        : unreadCount}
                </span>
            )}
        </button>
    );
}