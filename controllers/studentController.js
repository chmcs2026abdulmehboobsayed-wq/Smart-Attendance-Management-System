const User = require("../models/User");
const Subject = require("../models/Subject");
const Enrollment = require("../models/Enrollment");

// ==========================================
// STUDENT DASHBOARD
// ==========================================

const getDashboard = async (req, res) => {
    try {
        const studentId = req.user._id;

        const enrollments = await Enrollment.find({
            studentId,
            status: "active"
        }).populate("classId", "name section academicYear");

        const classIds = enrollments
            .filter(item => item.classId)
            .map(item => item.classId._id);

        const subjects = await Subject.find({
            classId: { $in: classIds },
            isActive: true
        }).populate("teacherId", "name email");

        res.status(200).json({
            success: true,
            dashboard: {
                student: {
                    id: req.user._id,
                    name: req.user.name,
                    email: req.user.email,
                    studentId: req.user.studentId
                },
                totalClasses: classIds.length,
                totalSubjects: subjects.length,
                classes: enrollments,
                subjects
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to load dashboard.",
            error: error.message
        });
    }
};


// ==========================================
// GET ENROLLED CLASSES
// ==========================================

const getMyClasses = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({
            studentId: req.user._id,
            status: "active"
        }).populate("classId", "name section academicYear");

        res.status(200).json({
            success: true,
            count: enrollments.length,
            classes: enrollments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// GET MY SUBJECTS
// ==========================================

const getMySubjects = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({
            studentId: req.user._id,
            status: "active"
        });

        const classIds = enrollments.map(item => item.classId);

        const subjects = await Subject.find({
            classId: { $in: classIds },
            isActive: true
        })
            .populate("classId", "name section")
            .populate("teacherId", "name email");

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


// ==========================================
// GET SUBJECT DETAILS
// ==========================================

const getSubjectDetails = async (req, res) => {
    try {
        const subject = await Subject.findById(req.params.subjectId)
            .populate("classId", "name section academicYear")
            .populate("teacherId", "name email");

        if (!subject || !subject.isActive) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        const enrollment = await Enrollment.findOne({
            studentId: req.user._id,
            classId: subject.classId._id,
            status: "active"
        });

        if (!enrollment) {
            return res.status(403).json({
                success: false,
                message: "You are not enrolled in this subject's class."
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


// ==========================================
// UPDATE STUDENT PROFILE
// ==========================================

const updateProfile = async (req, res) => {
    try {
        const { name, profileImage } = req.body;

        const student = await User.findOne({
            _id: req.user._id,
            role: "student"
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student account not found."
            });
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty."
                });
            }

            student.name = name.trim();
        }

        if (profileImage !== undefined) {
            student.profileImage = profileImage;
        }

        await student.save();

        res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                studentId: student.studentId,
                profileImage: student.profileImage
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// GET STUDENT PROFILE
// ==========================================

const getProfile = async (req, res) => {
    try {
        const student = await User.findById(req.user._id)
            .select("-password");

        res.status(200).json({
            success: true,
            student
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
    getMyClasses,
    getMySubjects,
    getSubjectDetails,
    updateProfile,
    getProfile
};