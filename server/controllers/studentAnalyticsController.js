const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Enrollment = require("../models/Enrollment");

const getStudentAnalytics = async (req, res) => {
    try {
        const studentId = req.user._id;

        const enrollments = await Enrollment.find({
            studentId,
            status: "active"
        }).select("classId");

        const classIds = enrollments.map(item => item.classId);

        if (!classIds.length) {
            return res.status(200).json({
                success: true,
                analytics: {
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
                    subjectBreakdown: [],
                    monthlyTrend: [],
                    recentAttendance: [],
                    streak: {
                        current: 0,
                        longest: 0
                    }
                }
            });
        }

        const sessions = await AttendanceSession.find({
            classId: { $in: classIds },
            status: "ended"
        })
            .populate("subjectId", "name code")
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

        const attendance = sessions.map(session => {
            const record = recordMap.get(String(session._id));

            return {
                sessionId: session._id,
                subject: session.subjectId?.name || "Unknown Subject",
                subjectCode: session.subjectId?.code || "",
                date: session.startTime,
                status: record?.status || "absent",
                markedAt: record?.markedAt || null
            };
        });

        const summary = {
            totalSessions: attendance.length,
            present: 0,
            late: 0,
            partial: 0,
            absent: 0,
            pendingReview: 0,
            attended: 0,
            attendancePercentage: 0
        };

        attendance.forEach(item => {
            switch (item.status) {
                case "present":
                    summary.present++;
                    break;

                case "late":
                    summary.late++;
                    break;

                case "partial":
                    summary.partial++;
                    break;

                case "pending_review":
                    summary.pendingReview++;
                    break;

                default:
                    summary.absent++;
            }
        });

        summary.attended =
            summary.present +
            summary.late +
            summary.partial;

        summary.attendancePercentage =
            summary.totalSessions
                ? Number(
                    (
                        summary.attended /
                        summary.totalSessions *
                        100
                    ).toFixed(2)
                )
                : 0;

        // SUBJECT-WISE ANALYTICS

        const subjectMap = new Map();

        attendance.forEach(item => {
            const key = item.subject;

            if (!subjectMap.has(key)) {
                subjectMap.set(key, {
                    subject: item.subject,
                    total: 0,
                    present: 0,
                    late: 0,
                    partial: 0,
                    absent: 0,
                    pendingReview: 0,
                    attended: 0
                });
            }

            const subject = subjectMap.get(key);

            subject.total++;

            if (item.status === "present") {
                subject.present++;
                subject.attended++;
            } else if (item.status === "late") {
                subject.late++;
                subject.attended++;
            } else if (item.status === "partial") {
                subject.partial++;
                subject.attended++;
            } else if (item.status === "pending_review") {
                subject.pendingReview++;
            } else {
                subject.absent++;
            }
        });

        const subjectBreakdown = Array.from(
            subjectMap.values()
        ).map(item => ({
            ...item,
            percentage: item.total
                ? Number(
                    (
                        item.attended /
                        item.total *
                        100
                    ).toFixed(2)
                )
                : 0
        }));

        // LAST SIX MONTHS TREND

        const monthlyTrend = [];

        const now = new Date();

        for (let i = 5; i >= 0; i--) {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            const year = date.getFullYear();
            const month = date.getMonth();

            const monthRecords = attendance.filter(item => {
                const itemDate = new Date(item.date);

                return (
                    itemDate.getFullYear() === year &&
                    itemDate.getMonth() === month
                );
            });

            const attended = monthRecords.filter(item =>
                ["present", "late", "partial"].includes(item.status)
            ).length;

            monthlyTrend.push({
                month: date.toLocaleDateString("en-IN", {
                    month: "short",
                    year: "2-digit"
                }),
                total: monthRecords.length,
                attended,
                percentage: monthRecords.length
                    ? Number(
                        (
                            attended /
                            monthRecords.length *
                            100
                        ).toFixed(2)
                    )
                    : 0
            });
        }

        // ATTENDANCE STREAK

        let currentStreak = 0;
        let longestStreak = 0;
        let runningStreak = 0;

        const isAttended = item =>
            ["present", "late", "partial"].includes(item.status);

        attendance.forEach(item => {
            if (isAttended(item)) {
                runningStreak++;
                longestStreak = Math.max(
                    longestStreak,
                    runningStreak
                );
            } else {
                runningStreak = 0;
            }
        });

        for (let i = attendance.length - 1; i >= 0; i--) {
            if (isAttended(attendance[i])) {
                currentStreak++;
            } else {
                break;
            }
        }

        // RECENT ATTENDANCE

        const recentAttendance = attendance
            .slice()
            .reverse()
            .slice(0, 10);

        return res.status(200).json({
            success: true,

            analytics: {
                summary,
                subjectBreakdown,
                monthlyTrend,
                recentAttendance,

                streak: {
                    current: currentStreak,
                    longest: longestStreak
                }
            }
        });

    } catch (error) {
        console.error("Student analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load student analytics."
        });
    }
};

module.exports = {
    getStudentAnalytics
};