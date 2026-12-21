const AttendanceRecord = require("../models/AttendanceRecord");
const AttendanceDispute = require("../models/AttendanceDispute");
const Notification = require("../models/Notification");
const Announcement = require("../models/Announcement");
const Enrollment = require("../models/Enrollment");

const getStudentTimeline = async (req, res) => {
    try {
        const studentId = req.user._id;
        const now = new Date();

        const enrollments = await Enrollment.find({
            studentId,
            status: "active"
        }).select("classId");

        const classIds = enrollments.map(item => item.classId);

        const [
            attendanceRecords,
            disputes,
            notifications,
            announcements
        ] = await Promise.all([
            AttendanceRecord.find({ studentId })
                .sort({ createdAt: -1 })
                .limit(100)
                .populate({
                    path: "sessionId",
                    select: "subjectId classId startTime endTime",
                    populate: [
                        {
                            path: "subjectId",
                            select: "name code"
                        },
                        {
                            path: "classId",
                            select: "name section"
                        }
                    ]
                })
                .lean(),

            AttendanceDispute.find({ studentId })
                .sort({ createdAt: -1 })
                .limit(100)
                .populate({
                    path: "attendanceRecordId",
                    populate: {
                        path: "sessionId",
                        populate: {
                            path: "subjectId",
                            select: "name code"
                        }
                    }
                })
                .lean(),

            Notification.find({ userId: studentId })
                .sort({ createdAt: -1 })
                .limit(50)
                .lean(),

            classIds.length
                ? Announcement.find({
                    classId: { $in: classIds },
                    isActive: true,
                    $or: [
                        { expiresAt: null },
                        { expiresAt: { $gt: now } }
                    ]
                })
                    .sort({ createdAt: -1 })
                    .limit(50)
                    .populate("subjectId", "name code")
                    .lean()
                : Promise.resolve([])
        ]);

        const activities = [];

        // Attendance activities
        attendanceRecords.forEach(record => {
            const session = record.sessionId;

            activities.push({
                id: `attendance-${record._id}`,
                type: "attendance",
                title: "Attendance Recorded",
                description: session?.subjectId?.name
                    ? `Attendance recorded for ${session.subjectId.name}.`
                    : "Your attendance record was updated.",
                status: record.status,
                date: record.markedAt || record.createdAt,
                referenceId: record._id,
                subject: session?.subjectId?.name || "Attendance",
                className: session?.classId?.name || ""
            });
        });

        // Correction request activities
        disputes.forEach(dispute => {
            const subject =
                dispute.attendanceRecordId
                    ?.sessionId
                    ?.subjectId
                    ?.name || "Attendance";

            activities.push({
                id: `correction-created-${dispute._id}`,
                type: "correction",
                title: "Correction Request Submitted",
                description: `You requested an attendance correction for ${subject}.`,
                status: dispute.status,
                date: dispute.createdAt,
                referenceId: dispute._id,
                subject
            });

            if (dispute.reviewedAt) {
                activities.push({
                    id: `correction-reviewed-${dispute._id}`,
                    type: "correction_review",
                    title: dispute.status === "approved"
                        ? "Correction Request Approved"
                        : "Correction Request Rejected",
                    description: dispute.reviewerNote
                        ? dispute.reviewerNote
                        : `Your correction request for ${subject} was ${dispute.status}.`,
                    status: dispute.status,
                    date: dispute.reviewedAt,
                    referenceId: dispute._id,
                    subject
                });
            }
        });

        // Notification activities
        notifications.forEach(notification => {
            activities.push({
                id: `notification-${notification._id}`,
                type: "notification",
                title: notification.title,
                description: notification.message,
                status: notification.isRead ? "read" : "unread",
                date: notification.createdAt,
                referenceId: notification._id
            });
        });

        // Announcement activities
        announcements.forEach(announcement => {
            activities.push({
                id: `announcement-${announcement._id}`,
                type: "announcement",
                title: announcement.title,
                description: announcement.message,
                status: announcement.priority,
                date: announcement.createdAt,
                referenceId: announcement._id,
                subject: announcement.subjectId?.name || "General"
            });
        });

        activities.sort(
            (a, b) => new Date(b.date) - new Date(a.date)
        );

        const timeline = activities.slice(0, 150);

        return res.status(200).json({
            success: true,
            count: timeline.length,
            timeline
        });

    } catch (error) {
        console.error("Student timeline error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load student activity timeline."
        });
    }
};

module.exports = {
    getStudentTimeline
};