const User = require("../models/User");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Enrollment = require("../models/Enrollment");
const TeacherAssignment = require("../models/TeacherAssignment");

const getAssignedSubjects = async (teacherId) => {
    const assignments = await TeacherAssignment.find({
        teacherId,
        isActive: true
    }).select("subjectId");

    const subjectIds = assignments.map(item => item.subjectId);

    return Subject.find({
        $or: [
            { _id: { $in: subjectIds } },
            { teacherId }
        ],
        isActive: true
    }).populate("classId", "name section academicYear isActive");
};

// TEACHER DASHBOARD
const getDashboard = async (req, res) => {
    try {
        const teacherId = req.user._id;

        const subjects = await getAssignedSubjects(teacherId);

        const classIds = [
            ...new Set(
                subjects.map(subject => subject.classId?._id?.toString())
                    .filter(Boolean)
            )
        ];

        const [studentCount, activeSubjects] = await Promise.all([
            Enrollment.countDocuments({
                classId: { $in: classIds },
                status: "active"
            }),
            Promise.resolve(subjects.length)
        ]);

        res.status(200).json({
            success: true,
            dashboard: {
                teacher: {
                    name: req.user.name,
                    email: req.user.email,
                    employeeId: req.user.employeeId
                },
                totalSubjects: activeSubjects,
                totalClasses: classIds.length,
                totalEnrolledStudents: studentCount
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET MY SUBJECTS
const getMySubjects = async (req, res) => {
    try {
        const subjects = await getAssignedSubjects(req.user._id);

        res.status(200).json({
            success: true,
            count: subjects.length,
            subjects
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET MY CLASSES
const getMyClasses = async (req, res) => {
    try {
        const subjects = await getAssignedSubjects(req.user._id);

        const classMap = new Map();

        subjects.forEach(subject => {
            if (subject.classId && subject.classId.isActive) {
                classMap.set(
                    subject.classId._id.toString(),
                    subject.classId
                );
            }
        });

        const classes = Array.from(classMap.values());

        res.status(200).json({
            success: true,
            count: classes.length,
            classes
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET CLASS STUDENTS
const getClassStudents = async (req, res) => {
    try {
        const { classId } = req.params;

        const subjects = await getAssignedSubjects(req.user._id);

        const assigned = subjects.some(
            subject => String(subject.classId?._id) === String(classId)
        );

        if (!assigned) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this class."
            });
        }

        const enrollments = await Enrollment.find({
            classId,
            status: "active"
        }).populate(
            "studentId",
            "name email studentId profileImage isActive"
        );

        const students = enrollments
            .filter(item => item.studentId && item.studentId.isActive)
            .map(item => ({
                enrollmentId: item._id,
                id: item.studentId._id,
                name: item.studentId.name,
                email: item.studentId.email,
                studentId: item.studentId.studentId,
                profileImage: item.studentId.profileImage
            }));

        res.status(200).json({
            success: true,
            count: students.length,
            students
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET SUBJECT DETAILS
const getSubjectDetails = async (req, res) => {
    try {
        const subjects = await getAssignedSubjects(req.user._id);

        const subject = subjects.find(
            item => String(item._id) === String(req.params.subjectId)
        );

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Assigned subject not found."
            });
        }

        res.status(200).json({
            success: true,
            subject
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE PROFILE
const updateProfile = async (req, res) => {
    try {
        const { name, profileImage } = req.body;

        const teacher = await User.findOne({
            _id: req.user._id,
            role: "teacher"
        });

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Teacher account not found."
            });
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty."
                });
            }

            teacher.name = name.trim();
        }

        if (profileImage !== undefined) {
            teacher.profileImage = profileImage;
        }

        await teacher.save();

        res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            teacher: {
                id: teacher._id,
                name: teacher.name,
                email: teacher.email,
                employeeId: teacher.employeeId,
                profileImage: teacher.profileImage
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getDashboard,
    getMySubjects,
    getMyClasses,
    getClassStudents,
    getSubjectDetails,
    updateProfile
};