const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const {
    createTeacher,
    createStudent,
    getTeachers,
    getStudents,
    updateUser,
    toggleUserStatus,
    createClass,
    getClasses,
    createSubject,
    getSubjects,
    assignTeacher,
    enrollStudent,
    getEnrollments
} = require("../controllers/adminController");

const router = express.Router();

router.use(protect, adminOnly);

// Teachers
router.post("/teachers", createTeacher);
router.get("/teachers", getTeachers);

// Students
router.post("/students", createStudent);
router.get("/students", getStudents);

// Users
router.put("/users/:id", updateUser);
router.patch("/users/:id/status", toggleUserStatus);

// Classes
router.post("/classes", createClass);
router.get("/classes", getClasses);

// Subjects
router.post("/subjects", createSubject);
router.get("/subjects", getSubjects);
router.patch("/subjects/:subjectId/assign-teacher", assignTeacher);

// Enrollments
router.post("/enrollments", enrollStudent);
router.get("/enrollments", getEnrollments);

module.exports = router;