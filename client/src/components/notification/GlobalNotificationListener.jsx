import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { connectSocket } from "../../services/socket";

export default function GlobalNotificationListener() {
    const location = useLocation();

    useEffect(() => {
        const socket = connectSocket();

        // Socket available nahi hai toh safely return
        if (!socket) return;

        const handleNotification = (notification) => {
            if (!notification) return;

            // Notifications page par duplicate toast mat dikhao
            if (location.pathname.includes("/notifications")) {
                return;
            }

            toast(
                (notification.title || "New Notification") +
                (notification.message
                    ? `: ${notification.message}`
                    : ""),
                {
                    duration: 5000,
                    position: "top-right"
                }
            );
        };

        socket.on("new_notification", handleNotification);

        return () => {
            socket.off("new_notification", handleNotification);
        };
    }, [location.pathname]);

    return null;
}