const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const auditLogger = require("../middleware/auditLogger");

const { getAuditLogs } = require("../controllers/auditController");

const {
    createTeacher,
    createStudent,
    getTeachers,
    getStudents,
    updateUser,
    toggleUserStatus,
    createClass,
    getClasses,
    updateClass,
    toggleClassStatus,
    createSubject,
    getSubjects,
    updateSubject,
    toggleSubjectStatus,
    assignTeacher,
    enrollStudent,
    getEnrollments
} = require("../controllers/adminController");

const {
    getRegistrationRequests,
    approveRegistration,
    rejectRegistration
} = require("../controllers/registrationApprovalController");

const router = express.Router();

router.use(protect, adminOnly);
router.use(auditLogger);

router.get("/audit-logs", getAuditLogs);

// Registration approvals
router.get("/registration-requests", getRegistrationRequests);
router.patch("/registration-requests/:id/approve", approveRegistration);
router.patch("/registration-requests/:id/reject", rejectRegistration);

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
router.put("/classes/:id", updateClass);
router.patch("/classes/:id/status", toggleClassStatus);

// Subjects
router.post("/subjects", createSubject);
router.get("/subjects", getSubjects);
router.put("/subjects/:id", updateSubject);
router.patch("/subjects/:id/status", toggleSubjectStatus);
router.patch("/subjects/:subjectId/assign-teacher", assignTeacher);

// Enrollments
router.post("/enrollments", enrollStudent);
router.get("/enrollments", getEnrollments);

module.exports = router;