const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
} = require("../controllers/notificationController");

// All notification routes require login
router.use(protect);

// Get notifications
router.get("/", getNotifications);

// Mark all as read
router.patch("/read-all", markAllAsRead);

// Mark one as read
router.patch("/:id/read", markAsRead);

// Delete notification
router.delete("/:id", deleteNotification);

module.exports = router;