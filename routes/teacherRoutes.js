const express = require("express");

const { protect, authorize } = require("../middleware/authMiddleware");

const {
    getDashboard,
    getMySubjects,
    getMyClasses,
    getClassStudents,
    getSubjectDetails,
    updateProfile
} = require("../controllers/teacherController");

const router = express.Router();

// Only logged-in teachers
router.use(protect, authorize("teacher"));

// Dashboard
router.get("/dashboard", getDashboard);

// Subjects
router.get("/subjects", getMySubjects);
router.get("/subjects/:subjectId", getSubjectDetails);

// Classes
router.get("/classes", getMyClasses);
router.get("/classes/:classId/students", getClassStudents);

// Profile
router.put("/profile", updateProfile);

module.exports = router;