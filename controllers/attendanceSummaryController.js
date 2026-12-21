const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Enrollment = require("../models/Enrollment");
const Notification = require("../models/Notification");
const sendNotification = require("../utils/notificationService");

const REQUIRED_ATTENDANCE = 75;

const getMyAttendanceSummary = async (req, res) => {
    try {
        const studentId = req.user._id;

        const enrollments = await Enrollment.find({
            studentId,
            status: "active"
        }).select("classId");

        const classIds = enrollments
            .map(item => item.classId)
            .filter(Boolean);

        const sessions = await AttendanceSession.find({
            classId: { $in: classIds },
            status: "ended"
        })
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .sort({ startTime: 1 });

        const sessionIds = sessions.map(item => item._id);

        const records = await AttendanceRecord.find({
            studentId,
            sessionId: { $in: sessionIds }
        });

        const recordMap = new Map(
            records.map(record => [
                String(record.sessionId),
                record
            ])
        );

        const subjectMap = new Map();
        const attendance = [];

        let present = 0;
        let late = 0;
        let partial = 0;
        let absent = 0;
        let pendingReview = 0;
        let attended = 0;

        for (const session of sessions) {
            const record = recordMap.get(String(session._id));
            const status = record?.status || "absent";

            if (status === "present") {
                present++;
                attended++;
            } else if (status === "late") {
                late++;
                attended++;
            } else if (status === "partial") {
                partial++;
                attended++;
            } else if (status === "pending_review") {
                pendingReview++;
            } else {
                absent++;
            }

            const subjectId = String(
                session.subjectId?._id || "unknown"
            );

            const subjectName =
                session.subjectId?.name || "Unknown Subject";

            if (!subjectMap.has(subjectId)) {
                subjectMap.set(subjectId, {
                    subjectId,
                    subjectName,
                    total: 0,
                    attended: 0,
                    present: 0,
                    late: 0,
                    partial: 0,
                    absent: 0,
                    pendingReview: 0
                });
            }

            const subject = subjectMap.get(subjectId);

            subject.total++;

            if (status === "present") {
                subject.present++;
                subject.attended++;
            } else if (status === "late") {
                subject.late++;
                subject.attended++;
            } else if (status === "partial") {
                subject.partial++;
                subject.attended++;
            } else if (status === "pending_review") {
                subject.pendingReview++;
            } else {
                subject.absent++;
            }

            // Calendar-compatible session structure
            attendance.push({
                _id: record?._id || session._id,

                sessionId: {
                    _id: session._id,
                    subjectId: session.subjectId,
                    classId: session.classId,
                    startTime: session.startTime
                },

                subjectId: session.subjectId?._id,
                subjectName,

                classId: session.classId,

                startTime: session.startTime,
                markedAt: record?.markedAt || null,

                status
            });
        }

        const total = sessions.length;

        const percentage = total
            ? Number(((attended / total) * 100).toFixed(2))
            : 0;

        const subjectBreakdown = Array.from(
            subjectMap.values()
        ).map(subject => ({
            ...subject,

            percentage: subject.total
                ? Number(
                    (
                        subject.attended /
                        subject.total *
                        100
                    ).toFixed(2)
                )
                : 0
        }));

        // Attendance shortage alerts
        const shortageAlerts = [];

        for (const subject of subjectBreakdown) {
            if (
                subject.percentage < REQUIRED_ATTENDANCE &&
                subject.total > 0
            ) {
                const requiredClasses = Math.ceil(
                    Math.max(
                        0,
                        (
                            REQUIRED_ATTENDANCE * subject.total -
                            100 * subject.attended
                        ) /
                        (100 - REQUIRED_ATTENDANCE)
                    )
                );

                const alertLevel =
                    subject.percentage < 60
                        ? "critical"
                        : "warning";

                const message =
                    `Your attendance in ${subject.subjectName} is ` +
                    `${subject.percentage}%. Attend the next ` +
                    `${requiredClasses} consecutive classes to reach ` +
                    `${REQUIRED_ATTENDANCE}%.`;

                shortageAlerts.push({
                    subjectId: subject.subjectId,
                    subjectName: subject.subjectName,

                    attendancePercentage: subject.percentage,
                    percentage: subject.percentage,

                    totalSessions: subject.total,
                    attended: subject.attended,

                    requiredAttendance: REQUIRED_ATTENDANCE,
                    requiredClasses,

                    alertLevel,
                    message
                });

                const existingNotification =
                    await Notification.findOne({
                        userId: studentId,
                        type: "shortage",
                        referenceId: subject.subjectId
                    });

                if (existingNotification) {
                    existingNotification.message = message;
                    existingNotification.isRead = false;

                    await existingNotification.save();
                } else {
                    await sendNotification(
                        req.app.get("io"),
                        studentId,
                        "Attendance Shortage Alert",
                        message,
                        "shortage",
                        subject.subjectId
                    );
                }
            } else {
                // Mark old shortage notification as read
                await Notification.updateOne(
                    {
                        userId: studentId,
                        type: "shortage",
                        referenceId: subject.subjectId,
                        isRead: false
                    },
                    {
                        $set: { isRead: true }
                    }
                );
            }
        }

        return res.status(200).json({
            success: true,

            requiredAttendance: REQUIRED_ATTENDANCE,

            summary: {
                totalSessions: total,
                present,
                late,
                partial,
                absent,
                pendingReview,
                attended,
                attendancePercentage: percentage
            },

            attendance,
            subjectBreakdown,
            shortageAlerts
        });

    } catch (error) {
        console.error("Attendance summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch attendance summary."
        });
    }
};

module.exports = {
    getMyAttendanceSummary
};