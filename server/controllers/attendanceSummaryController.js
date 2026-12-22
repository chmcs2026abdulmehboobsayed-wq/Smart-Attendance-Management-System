const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Enrollment = require("../models/Enrollment");
const Notification = require("../models/Notification");
const sendNotification = require("../utils/notificationService");

const REQUIRED_ATTENDANCE = 75;

const getMyAttendanceSummary = async (req, res) => {
    try {
        const studentId = req.user._id;

        // 1. Get student's active enrollments
        const enrollments = await Enrollment.find({
            studentId,
            status: "active"
        }).select("classId");

        const classIds = [
            ...new Set(
                enrollments
                    .map(item => String(item.classId))
                    .filter(Boolean)
            )
        ];

        if (classIds.length === 0) {
            return res.status(200).json({
                success: true,
                requiredAttendance: REQUIRED_ATTENDANCE,
                summary: {
                    totalSessions: 0,
                    present: 0,
                    late: 0,
                    partial: 0,
                    absent: 0,
                    pendingReview: 0,
                    attended: 0,
                    attendancePercentage: 0
                },
                attendance: [],
                subjectBreakdown: [],
                shortageAlerts: []
            });
        }

        // 2. Get ended sessions
        const sessions = await AttendanceSession.find({
            classId: { $in: classIds },
            status: "ended"
        })
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .sort({ startTime: -1 });

        const sessionIds = sessions.map(session => session._id);

        // 3. Get attendance records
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

        // 4. Prepare attendance calculations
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

            const subjectCode =
                session.subjectId?.code || "";

            if (!subjectMap.has(subjectId)) {
                subjectMap.set(subjectId, {
                    subjectId,
                    subjectName,
                    subjectCode,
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
                subjectCode,

                classId: session.classId,

                startTime: session.startTime,
                markedAt: record?.markedAt || null,

                status
            });
        }

        // 5. Overall attendance percentage
        const total = sessions.length;

        const percentage = total
            ? Number(((attended / total) * 100).toFixed(2))
            : 0;

        // 6. Subject-wise percentage
        const subjectBreakdown = Array.from(
            subjectMap.values()
        ).map(subject => ({
            ...subject,

            percentage: subject.total
                ? Number(
                    (
                        (subject.attended / subject.total) *
                        100
                    ).toFixed(2)
                )
                : 0
        }));

        // 7. Get existing shortage notifications together
        const validSubjectIds = subjectBreakdown
            .map(subject => subject.subjectId)
            .filter(id => id !== "unknown");

        const existingNotifications = await Notification.find({
            userId: studentId,
            type: "shortage",
            referenceId: { $in: validSubjectIds }
        });

        const notificationMap = new Map(
            existingNotifications.map(notification => [
                String(notification.referenceId),
                notification
            ])
        );

        // 8. Generate shortage alerts
        const shortageAlerts = [];
        const recoveredSubjectIds = [];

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
                    subjectCode: subject.subjectCode,

                    attendancePercentage: subject.percentage,
                    percentage: subject.percentage,

                    totalSessions: subject.total,
                    attended: subject.attended,

                    requiredAttendance: REQUIRED_ATTENDANCE,
                    requiredClasses,

                    alertLevel,
                    message
                });

                const existingNotification = notificationMap.get(
                    subject.subjectId
                );

                if (existingNotification) {
                    // Only update and mark unread if the alert changed.
                    if (existingNotification.message !== message) {
                        existingNotification.message = message;
                        existingNotification.isRead = false;

                        await existingNotification.save();
                    }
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
            } else if (subject.subjectId !== "unknown") {
                recoveredSubjectIds.push(subject.subjectId);
            }
        }

        // 9. Mark recovered shortage notifications as read
        if (recoveredSubjectIds.length > 0) {
            await Notification.updateMany(
                {
                    userId: studentId,
                    type: "shortage",
                    referenceId: { $in: recoveredSubjectIds },
                    isRead: false
                },
                {
                    $set: { isRead: true }
                }
            );
        }

        // 10. Send final response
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
        console.error(
            "Attendance summary error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to fetch attendance summary."
        });
    }
};

module.exports = {
    getMyAttendanceSummary
};