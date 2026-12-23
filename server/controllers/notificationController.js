const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// GET NOTIFICATIONS
const getNotifications = async (req, res) => {
    try {
        const userId = req.user._id;

        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const filter = { userId };

        if (req.query.unread === "true") {
            filter.isRead = false;
        }

        if (req.query.type) {
            const allowedTypes = [
                "announcement",
                "attendance",
                "shortage",
                "correction",
                "system",
                "general"
            ];

            if (!allowedTypes.includes(req.query.type)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid notification type."
                });
            }

            filter.type = req.query.type;
        }

        const [notifications, total, unreadCount] =
            await Promise.all([
                Notification.find(filter)
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit)
                    .lean()
                    .maxTimeMS(10000),

                Notification.countDocuments(filter)
                    .maxTimeMS(10000),

                Notification.countDocuments({
                    userId,
                    isRead: false
                }).maxTimeMS(10000)
            ]);

        return res.status(200).json({
            success: true,
            notifications,
            total,
            unreadCount,
            page,
            limit,
            pages: Math.max(1, Math.ceil(total / limit))
        });

    } catch (error) {
        console.error("Get Notifications Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch notifications.",
            error: error.message
        });
    }
};


// MARK SINGLE NOTIFICATION AS READ
const markAsRead = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                userId: req.user._id
            },
            {
                $set: { isRead: true }
            },
            { new: true }
        ).maxTimeMS(10000);

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });

    } catch (error) {
        console.error("Mark Notification Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to mark notification as read."
        });
    }
};


// MARK ALL NOTIFICATIONS AS READ
const markAllAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            {
                userId: req.user._id,
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        ).maxTimeMS(10000);

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark All Notifications Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
};


// DELETE NOTIFICATION
const deleteNotification = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            userId: req.user._id
        }).maxTimeMS(10000);

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully."
        });

    } catch (error) {
        console.error("Delete Notification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete notification."
        });
    }
};


module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
};