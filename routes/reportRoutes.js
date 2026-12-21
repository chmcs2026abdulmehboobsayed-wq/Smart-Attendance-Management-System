const express = require("express");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    getOverview,
    getAttendanceReport,
    getClassReport
} = require("../controllers/reportController");

const router = express.Router();

router.use(
    protect,
    authorize("admin", "teacher")
);

router.get("/overview", getOverview);

router.get("/attendance", getAttendanceReport);

router.get("/class/:classId", getClassReport);

module.exports = router;