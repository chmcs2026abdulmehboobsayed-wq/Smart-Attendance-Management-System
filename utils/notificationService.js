const Notification = require("../models/Notification");

const sendNotification = async (io, userId, title, message, type, relatedId = null) => {
    const notification = await Notification.create({
        userId,
        title,
        message,
        type,
        relatedId
    });

    if (io) {
        io.to(`user_${userId}`).emit("new_notification", notification);
    }

    return notification;
};

module.exports = sendNotification;