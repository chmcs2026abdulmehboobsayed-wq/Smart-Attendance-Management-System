const Announcement = require("../models/Announcement");
const Subject = require("../models/Subject");
const TeacherAssignment = require("../models/TeacherAssignment");
const Enrollment = require("../models/Enrollment");
const sendNotification = require("../utils/notificationService");


const createAnnouncement = async (req, res) => {
    try {
        const { title, message, subjectId } = req.body;

        if (!title || !message || !subjectId) {
            return res.status(400).json({
                success: false,
                message: "Title, message and subject are required."
            });
        }

        const subject = await Subject.findOne({
            _id: subjectId,
            isActive: true
        });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found or inactive."
            });
        }

        if (req.user.role === "teacher") {
            const assignment = await TeacherAssignment.findOne({
                teacherId: req.user._id,
                subjectId: subject._id,
                isActive: true
            });

            const legacyAssignment =
                subject.teacherId &&
                subject.teacherId.toString() === req.user._id.toString();

            if (!assignment && !legacyAssignment) {
                return res.status(403).json({
                    success: false,
                    message: "You are not assigned to this subject."
                });
            }
        }

        const announcement = await Announcement.create({
            title: title.trim(),
            message: message.trim(),
            subjectId: subject._id,
            classId: subject.classId,
            createdBy: req.user._id
        });

        const enrollments = await Enrollment.find({
            classId: subject.classId,
            status: "active"
        }).select("studentId");

        const io = req.app.get("io");

        await Promise.all(
            enrollments.map(enrollment =>
                sendNotification(
                    io,
                    enrollment.studentId,
                    "New Announcement",
                    `${title.trim()}: ${message.trim()}`,
                    "announcement",
                    announcement._id
                )
            )
        );

        return res.status(201).json({
            success: true,
            message: "Announcement published successfully.",
            announcement,
            notifiedStudents: enrollments.length
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const getAnnouncements = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "teacher") {
            filter.createdBy = req.user._id;
        }

        if (req.user.role === "student") {
            const enrollments = await Enrollment.find({
                studentId: req.user._id,
                status: "active"
            }).select("classId");

            const classIds = enrollments.map(item => item.classId);

            filter.classId = { $in: classIds };
        }

        const announcements = await Announcement.find(filter)
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .populate("createdBy", "name role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: announcements.length,
            announcements
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const deleteAnnouncement = async (req, res) => {
    try {
        const announcement = await Announcement.findById(
            req.params.id
        );

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: "Announcement not found."
            });
        }

        if (
            req.user.role === "teacher" &&
            announcement.createdBy.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You can delete only your own announcements."
            });
        }

        await Announcement.findByIdAndDelete(announcement._id);

        return res.status(200).json({
            success: true,
            message: "Announcement deleted successfully."
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createAnnouncement,
    getAnnouncements,
    deleteAnnouncement
};