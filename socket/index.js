const { Server } = require("socket.io");
const socketHandler = require("./socketHandler");

const initializeSocket = (server) => {

    const allowedOrigin =
        process.env.CLIENT_URL || "http://localhost:5173";

    const io = new Server(server, {
        cors: {
            origin: allowedOrigin,
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    socketHandler(io);

    console.log("Socket.IO initialized successfully!");

    return io;
};

module.exports = initializeSocket;