const express = require("express");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    getClassAnalytics,
    getStudentPerformance
} = require("../controllers/adminAnalyticsController");

const router = express.Router();

// Class-wise Analytics
router.get(
    "/classes",
    protect,
    authorize("admin"),
    getClassAnalytics
);

// Student Performance Analytics
router.get(
    "/students",
    protect,
    authorize("admin"),
    getStudentPerformance
);

module.exports = router;