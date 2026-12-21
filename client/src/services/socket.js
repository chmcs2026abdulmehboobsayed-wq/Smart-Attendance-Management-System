import { io } from "socket.io-client";
import { getStoredToken } from "./api";

let socket = null;

export const connectSocket = () => {
    const token = getStoredToken();

    if (!token) {
        return null;
    }

    if (socket?.connected) {
        return socket;
    }

    if (socket) {
        socket.disconnect();
    }

    const socketURL =
        import.meta.env.VITE_SOCKET_URL ||
        import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
        "http://localhost:5000";

    socket = io(socketURL, {
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
    });

    socket.on("connect_error", (error) => {
        console.error("Socket connection failed:", error.message);
    });

    return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};