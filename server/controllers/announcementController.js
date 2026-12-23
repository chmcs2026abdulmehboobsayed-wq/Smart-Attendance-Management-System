const mongoose = require("mongoose");

const Announcement = require("../models/Announcement");
const Subject = require("../models/Subject");
const TeacherAssignment = require("../models/TeacherAssignment");
const Enrollment = require("../models/Enrollment");

const sendNotification = require("../utils/notificationService");

const validPriorities = ["normal", "important", "urgent"];

const canManageAnnouncement = (announcement, user) => {
    if (user.role === "admin") return true;

    return (
        user.role === "teacher" &&
        String(announcement.createdBy) === String(user._id)
    );
};


// CREATE ANNOUNCEMENT
const createAnnouncement = async (req, res) => {
    try {
        const title = String(req.body.title || "").trim();
        const message = String(req.body.message || "").trim();

        const { subjectId } = req.body;

        const priority = req.body.priority || "normal";
        const isPinned = req.body.isPinned === true;

        if (!title || !message || !subjectId) {
            return res.status(400).json({
                success: false,
                message: "Title, message and subject are required."
            });
        }

        if (!mongoose.isValidObjectId(subjectId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subject ID."
            });
        }

        if (title.length > 120 || message.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Title or message exceeds the allowed length."
            });
        }

        if (!validPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid announcement priority."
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

        // Verify teacher assignment
        if (req.user.role === "teacher") {
            const assignment = await TeacherAssignment.findOne({
                teacherId: req.user._id,
                subjectId: subject._id,
                isActive: true
            });

            const legacyAssignment =
                subject.teacherId &&
                String(subject.teacherId) === String(req.user._id);

            if (!assignment && !legacyAssignment) {
                return res.status(403).json({
                    success: false,
                    message: "You are not assigned to this subject."
                });
            }
        }

        // Validate expiry date
        let expiresAt = null;

        if (req.body.expiresAt) {
            expiresAt = new Date(req.body.expiresAt);

            if (
                Number.isNaN(expiresAt.getTime()) ||
                expiresAt <= new Date()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Expiry date must be in the future."
                });
            }
        }

        // Create announcement
        const announcement = await Announcement.create({
            title,
            message,
            subjectId: subject._id,
            classId: subject.classId,
            createdBy: req.user._id,
            priority,
            isPinned,
            expiresAt
        });

        // Find active students enrolled in this class
        const enrollments = await Enrollment.find({
            classId: subject.classId,
            status: "active"
        })
            .select("studentId")
            .lean();

        // Remove duplicate student IDs
        const studentIds = [
            ...new Set(
                enrollments
                    .filter(item => item.studentId)
                    .map(item => String(item.studentId))
            )
        ];

        const io = req.app.get("io");

        // Send notification to every enrolled student
        const notificationResults = await Promise.allSettled(
            studentIds.map(studentId =>
                sendNotification(
                    io,
                    studentId,
                    priority === "urgent"
                        ? "Urgent Announcement"
                        : "New Announcement",
                    `${title}: ${message}`,
                    "announcement",
                    announcement._id
                )
            )
        );

        const successfulNotifications =
            notificationResults.filter(
                result => result.status === "fulfilled"
            ).length;

        const failedNotifications =
            notificationResults.length - successfulNotifications;

        console.log("Announcement published:", announcement._id);
        console.log("Target students:", studentIds.length);
        console.log("Successful notifications:", successfulNotifications);
        console.log("Failed notifications:", failedNotifications);

        return res.status(201).json({
            success: true,
            message: "Announcement published successfully.",
            announcement,
            totalStudents: studentIds.length,
            notifiedStudents: successfulNotifications,
            failedNotifications
        });

    } catch (error) {
        console.error("Create announcement error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to publish announcement."
        });
    }
};


// GET ANNOUNCEMENTS
const getAnnouncements = async (req, res) => {
    try {
        const filter = {
            isActive: { $ne: false },
            $or: [
                { expiresAt: null },
                { expiresAt: { $exists: false } },
                { expiresAt: { $gt: new Date() } }
            ]
        };

        // Teacher sees only their own announcements
        if (req.user.role === "teacher") {
            filter.createdBy = req.user._id;
        }

        // Student sees announcements for their enrolled classes
        if (req.user.role === "student") {
            const enrollments = await Enrollment.find({
                studentId: req.user._id,
                status: "active"
            })
                .select("classId")
                .lean();

            const classIds = enrollments
                .filter(item => item.classId)
                .map(item => item.classId);

            if (classIds.length === 0) {
                return res.status(200).json({
                    success: true,
                    count: 0,
                    announcements: []
                });
            }

            filter.classId = {
                $in: classIds
            };
        }

        // Priority filter
        if (req.query.priority) {
            if (!validPriorities.includes(req.query.priority)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid priority filter."
                });
            }

            filter.priority = req.query.priority;
        }

        // Search filter
        if (req.query.search) {
            const search = String(req.query.search).trim();

            if (search.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Search query is too long."
                });
            }

            const escaped = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.$and = [
                {
                    $or: [
                        {
                            title: {
                                $regex: escaped,
                                $options: "i"
                            }
                        },
                        {
                            message: {
                                $regex: escaped,
                                $options: "i"
                            }
                        }
                    ]
                }
            ];
        }

        const announcements = await Announcement.find(filter)
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .populate("createdBy", "name role")
            .sort({
                isPinned: -1,
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            count: announcements.length,
            announcements
        });

    } catch (error) {
        console.error("Get announcements error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load announcements."
        });
    }
};


// UPDATE ANNOUNCEMENT
const updateAnnouncement = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid announcement ID."
            });
        }

        const announcement = await Announcement.findById(
            req.params.id
        );

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: "Announcement not found."
            });
        }

        if (!canManageAnnouncement(announcement, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You cannot edit this announcement."
            });
        }

        const updates = {};

        if (req.body.title !== undefined) {
            const title = String(req.body.title).trim();

            if (!title || title.length > 120) {
                return res.status(400).json({
                    success: false,
                    message: "Title must contain 1 to 120 characters."
                });
            }

            updates.title = title;
        }

        if (req.body.message !== undefined) {
            const message = String(req.body.message).trim();

            if (!message || message.length > 2000) {
                return res.status(400).json({
                    success: false,
                    message: "Message must contain 1 to 2000 characters."
                });
            }

            updates.message = message;
        }

        if (req.body.priority !== undefined) {
            if (!validPriorities.includes(req.body.priority)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid priority."
                });
            }

            updates.priority = req.body.priority;
        }

        if (req.body.isPinned !== undefined) {
            updates.isPinned = Boolean(req.body.isPinned);
        }

        if (req.body.expiresAt !== undefined) {
            if (!req.body.expiresAt) {
                updates.expiresAt = null;
            } else {
                const expiry = new Date(req.body.expiresAt);

                if (
                    Number.isNaN(expiry.getTime()) ||
                    expiry <= new Date()
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Expiry date must be in the future."
                    });
                }

                updates.expiresAt = expiry;
            }
        }

        Object.assign(announcement, updates);

        await announcement.save();

        return res.status(200).json({
            success: true,
            message: "Announcement updated successfully.",
            announcement
        });

    } catch (error) {
        console.error("Update announcement error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update announcement."
        });
    }
};


// DELETE ANNOUNCEMENT
const deleteAnnouncement = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid announcement ID."
            });
        }

        const announcement = await Announcement.findById(
            req.params.id
        );

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: "Announcement not found."
            });
        }

        if (!canManageAnnouncement(announcement, req.user)) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this announcement."
            });
        }

        await Announcement.findByIdAndDelete(announcement._id);

        return res.status(200).json({
            success: true,
            message: "Announcement deleted successfully."
        });

    } catch (error) {
        console.error("Delete announcement error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete announcement."
        });
    }
};


module.exports = {
    createAnnouncement,
    getAnnouncements,
    updateAnnouncement,
    deleteAnnouncement
};