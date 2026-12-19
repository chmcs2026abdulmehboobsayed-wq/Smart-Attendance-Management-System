const express = require("express");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    getDashboard,
    getMyClasses,
    getMySubjects,
    getSubjectDetails,
    updateProfile,
    getProfile
} = require("../controllers/studentController");

const router = express.Router();

router.use(protect, authorize("student"));

// Dashboard
router.get("/dashboard", getDashboard);

// Classes
router.get("/classes", getMyClasses);

// Subjects
router.get("/subjects", getMySubjects);
router.get("/subjects/:subjectId", getSubjectDetails);

// Profile
router.get("/profile", getProfile);
router.put("/profile", updateProfile);

module.exports = router;