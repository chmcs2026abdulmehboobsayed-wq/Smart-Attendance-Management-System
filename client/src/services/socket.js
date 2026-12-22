import { io } from "socket.io-client";
import { getStoredToken } from "./api";

let socket = null;

const getSocketURL = () => {
    if (import.meta.env.VITE_SOCKET_URL) {
        return import.meta.env.VITE_SOCKET_URL;
    }

    if (import.meta.env.VITE_API_URL) {
        return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "");
    }

    if (typeof window !== "undefined") {
        const protocol =
            window.location.protocol === "https:" ? "https:" : "http:";

        return `${protocol}//${window.location.hostname}:5000`;
    }

    return "http://localhost:5000";
};

export const connectSocket = () => {
    const token = getStoredToken();

    if (!token) return null;

    // Reuse existing socket connection or connection attempt.
    if (socket) {
        if (socket.auth?.token === token) {
            return socket;
        }

        socket.disconnect();
        socket = null;
    }

    socket = io(getSocketURL(), {
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        timeout: 20000,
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