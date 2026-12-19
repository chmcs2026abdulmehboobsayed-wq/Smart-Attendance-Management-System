const express = require("express");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    startSession,
    markAttendance,
    checkIn,
    getLiveAttendance,
    endSession,
    getMyAttendance
} = require("../controllers/attendanceController");

const router = express.Router();

// Teacher routes
router.post(
    "/start",
    protect,
    authorize("teacher"),
    startSession
);

router.get(
    "/live/:sessionId",
    protect,
    authorize("teacher"),
    getLiveAttendance
);

router.patch(
    "/end/:sessionId",
    protect,
    authorize("teacher"),
    endSession
);

// Student routes
router.post(
    "/mark",
    protect,
    authorize("student"),
    markAttendance
);

router.post(
    "/check-in",
    protect,
    authorize("student"),
    checkIn
);

router.get(
    "/my-attendance",
    protect,
    authorize("student"),
    getMyAttendance
);

module.exports = router;