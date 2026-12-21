const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");

const {
    getDashboard,
    getMyClasses,
    getMySubjects,
    getSubjectDetails,
    updateProfile,
    getProfile
} = require("../controllers/studentController");

const {
    getStudentAnalytics
} = require("../controllers/studentAnalyticsController");

const {
    getStudentTimeline
} = require("../controllers/studentTimelineController");

const router = express.Router();

router.use(protect, authorize("student"));

// Dashboard
router.get("/dashboard", getDashboard);

// Student Analytics
router.get("/analytics", getStudentAnalytics);

// Activity Timeline
router.get("/timeline", getStudentTimeline);

// Classes
router.get("/classes", getMyClasses);

// Subjects
router.get("/subjects", getMySubjects);
router.get("/subjects/:subjectId", getSubjectDetails);

// Profile
router.get("/profile", getProfile);
router.put("/profile", updateProfile);

module.exports = router;