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
    getMyAttendance,
    getTeacherSessionHistory
} = require("../controllers/attendanceController");

const {
    bulkMarkAttendance
} = require("../controllers/bulkAttendanceController");

const {
    getActiveSession,
    startSessionSafely
} = require("../controllers/activeSessionController");

const {
    getStudentActiveSessions
} = require("../controllers/studentAttendanceController");

const {
    generateAttendanceQR,
    scanAttendanceQR
} = require("../controllers/qrAttendanceController");

const {
    getMyAttendanceSummary
} = require("../controllers/attendanceSummaryController");

const router = express.Router();

// ============================================
// TEACHER ATTENDANCE
// ============================================

router.get(
    "/active",
    protect,
    authorize("teacher"),
    getActiveSession
);

router.post(
    "/start",
    protect,
    authorize("teacher"),
    startSessionSafely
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

router.get(
    "/history",
    protect,
    authorize("teacher"),
    getTeacherSessionHistory
);

// ============================================
// BULK ATTENDANCE
// ============================================

router.post(
    "/bulk-mark",
    protect,
    authorize("teacher"),
    bulkMarkAttendance
);

// ============================================
// QR ATTENDANCE
// ============================================

router.post(
    "/qr/:sessionId",
    protect,
    authorize("teacher"),
    generateAttendanceQR
);

router.post(
    "/qr/scan",
    protect,
    authorize("student"),
    scanAttendanceQR
);

// ============================================
// STUDENT ATTENDANCE
// ============================================

router.get(
    "/student-active",
    protect,
    authorize("student"),
    getStudentActiveSessions
);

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

router.get(
    "/my-summary",
    protect,
    authorize("student"),
    getMyAttendanceSummary
);

module.exports = router;