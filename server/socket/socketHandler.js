const jwt = require("jsonwebtoken");
const User = require("../models/User");

const socketHandler = (io) => {

    // Authenticate socket connection
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;

            if (!token) {
                return next(new Error("Authentication required."));
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            const user = await User.findById(decoded.id);

            if (!user || !user.isActive) {
                return next(new Error("Invalid user."));
            }

            socket.user = user;

            next();

        } catch (error) {
            next(new Error("Invalid or expired token."));
        }
    });

    // Connect user
    io.on("connection", (socket) => {

        const userRoom = `user_${socket.user._id}`;

        socket.join(userRoom);

        console.log(
            `${socket.user.name} connected to Socket.IO`
        );

        socket.on("disconnect", () => {
            console.log(
                `${socket.user.name} disconnected`
            );
        });

    });
};

module.exports = socketHandler;