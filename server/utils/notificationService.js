const Notification = require("../models/Notification");

const sendNotification = async (
    io,
    userId,
    title,
    message,
    type = "general",
    referenceId = null
) => {
    if (!userId || !title || !message) {
        throw new Error(
            "Notification requires userId, title and message."
        );
    }

    try {
        // Save notification in MongoDB
        const notification = await Notification.create({
            userId,
            title,
            message,
            type,
            referenceId
        });

        const payload = notification.toObject();

        // Send real-time notification to user's socket room
        if (io) {
            io.to(`user_${userId}`).emit(
                "new_notification",
                payload
            );
        }

        return notification;

    } catch (error) {
        console.error(
            `Notification failed for user ${userId}:`,
            error.message
        );

        throw error;
    }
};

module.exports = sendNotification;