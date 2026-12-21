const Notification = require("../models/Notification");

const sendNotification = async (
    io,
    userId,
    title,
    message,
    type = "general",
    referenceId = null
) => {
    try {
        if (!userId || !title || !message) {
            console.error("Notification requires userId, title and message.");
            return null;
        }

        const notification = await Notification.create({
            userId,
            title,
            message,
            type,
            referenceId
        });

        const payload = notification.toObject();

        if (io) {
            io.to(`user_${userId}`).emit(
                "new_notification",
                payload
            );
        }

        return notification;

    } catch (error) {
        console.error("Notification error:", error.message);
        return null;
    }
};

module.exports = sendNotification;