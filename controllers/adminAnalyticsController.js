const Enrollment = require("../models/Enrollment");
const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Class = require("../models/Class");
const User = require("../models/User");

// FEATURE 16: CLASS-WISE ANALYTICS
const getClassAnalytics = async (req, res) => {
    try {
        const [
            classes,
            enrollments,
            sessions,
            records
        ] = await Promise.all([
            Class.find({ isActive: true }).lean(),

            Enrollment.find({ status: "active" }).lean(),

            AttendanceSession.find({ status: "ended" })
                .populate("classId", "name section academicYear")
                .lean(),

            AttendanceRecord.find()
                .select("sessionId studentId status")
                .lean()
        ]);

        const analytics = classes.map((classItem) => {
            const classId = classItem._id.toString();

            const classEnrollments = enrollments.filter(
                (item) => item.classId.toString() === classId
            );

            const classSessions = sessions.filter(
                (item) =>
                    item.classId?._id?.toString() === classId
            );

            const sessionIds = new Set(
                classSessions.map((item) => item._id.toString())
            );

            const classRecords = records.filter(
                (item) =>
                    sessionIds.has(item.sessionId.toString())
            );

            const expectedRecords =
                classEnrollments.length * classSessions.length;

            const present = classRecords.filter(
                (item) => item.status === "present"
            ).length;

            const late = classRecords.filter(
                (item) => item.status === "late"
            ).length;

            const partial = classRecords.filter(
                (item) => item.status === "partial"
            ).length;

            const pending = classRecords.filter(
                (item) => item.status === "pending_review"
            ).length;

            const attended = present + late + partial;

            const absent = Math.max(
                0,
                expectedRecords - attended - pending
            );

            const percentage = expectedRecords > 0
                ? Number(
                    ((attended / expectedRecords) * 100).toFixed(2)
                )
                : 0;

            return {
                classId: classItem._id,
                className: classItem.name,
                section: classItem.section,
                academicYear: classItem.academicYear,
                totalStudents: classEnrollments.length,
                totalSessions: classSessions.length,
                expectedRecords,
                present,
                late,
                partial,
                absent,
                pending,
                attended,
                attendancePercentage: percentage,

                performance:
                    classSessions.length === 0
                        ? "No Data"
                        : percentage >= 85
                            ? "Excellent"
                            : percentage >= 75
                                ? "Good"
                                : percentage >= 60
                                    ? "Average"
                                    : "Needs Improvement"
            };
        });

        const rankedClasses = [...analytics]
            .filter((item) => item.totalSessions > 0)
            .sort(
                (a, b) =>
                    b.attendancePercentage - a.attendancePercentage
            );

        const totalStudents = analytics.reduce(
            (sum, item) => sum + item.totalStudents,
            0
        );

        const totalSessions = analytics.reduce(
            (sum, item) => sum + item.totalSessions,
            0
        );

        const totalExpected = analytics.reduce(
            (sum, item) => sum + item.expectedRecords,
            0
        );

        const totalAttended = analytics.reduce(
            (sum, item) => sum + item.attended,
            0
        );

        return res.status(200).json({
            success: true,

            overview: {
                totalClasses: analytics.length,
                totalStudents,
                totalSessions,

                overallAttendance: totalExpected > 0
                    ? Number(
                        ((totalAttended / totalExpected) * 100).toFixed(2)
                    )
                    : 0
            },

            bestPerformingClass: rankedClasses[0] || null,

            lowestPerformingClass:
                rankedClasses[rankedClasses.length - 1] || null,

            classes: analytics
        });

    } catch (error) {
        console.error("Class analytics error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate class analytics."
        });
    }
};


// FEATURE 17: STUDENT PERFORMANCE ANALYTICS
const getStudentPerformance = async (req, res) => {
    try {
        const { classId } = req.query;

        const enrollmentFilter = {
            status: "active"
        };

        if (classId) {
            if (!/^[0-9a-fA-F]{24}$/.test(classId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid class ID."
                });
            }

            enrollmentFilter.classId = classId;
        }

        const enrollments = await Enrollment.find(enrollmentFilter)
            .populate("studentId", "name email studentId isActive")
            .populate("classId", "name section academicYear")
            .lean();

        const validEnrollments = enrollments.filter(
            (item) =>
                item.studentId &&
                item.studentId.isActive !== false &&
                item.classId
        );

        const classIds = [
            ...new Set(
                validEnrollments.map(
                    (item) => item.classId._id.toString()
                )
            )
        ];

        const sessions = await AttendanceSession.find({
            status: "ended",
            classId: { $in: classIds }
        })
            .select("_id classId subjectId startTime endTime")
            .lean();

        const sessionIds = sessions.map((item) => item._id);

        const studentIds = validEnrollments.map(
            (item) => item.studentId._id
        );

        const records = await AttendanceRecord.find({
            sessionId: { $in: sessionIds },
            studentId: { $in: studentIds }
        })
            .select("sessionId studentId status markedAt")
            .lean();

        const students = validEnrollments.map((enrollment) => {
            const student = enrollment.studentId;
            const classItem = enrollment.classId;

            const studentId = student._id.toString();
            const currentClassId = classItem._id.toString();

            const classSessions = sessions.filter(
                (session) =>
                    session.classId.toString() === currentClassId
            );

            const classSessionIds = new Set(
                classSessions.map(
                    (session) => session._id.toString()
                )
            );

            const studentRecords = records.filter(
                (record) =>
                    record.studentId.toString() === studentId &&
                    classSessionIds.has(record.sessionId.toString())
            );

            const present = studentRecords.filter(
                (record) => record.status === "present"
            ).length;

            const late = studentRecords.filter(
                (record) => record.status === "late"
            ).length;

            const partial = studentRecords.filter(
                (record) => record.status === "partial"
            ).length;

            const pending = studentRecords.filter(
                (record) => record.status === "pending_review"
            ).length;

            const attended = present + late + partial;

            const totalSessions = classSessions.length;

            const absent = Math.max(
                0,
                totalSessions - attended - pending
            );

            const percentage = totalSessions > 0
                ? Number(
                    ((attended / totalSessions) * 100).toFixed(2)
                )
                : 0;

            let performance = "No Data";

            if (totalSessions > 0) {
                if (percentage >= 85) {
                    performance = "Excellent";
                } else if (percentage >= 75) {
                    performance = "Good";
                } else if (percentage >= 60) {
                    performance = "Average";
                } else {
                    performance = "Needs Improvement";
                }
            }

            return {
                studentId: student._id,
                name: student.name,
                email: student.email,
                collegeId: student.studentId,

                classId: classItem._id,
                className: classItem.name,
                section: classItem.section,

                totalSessions,
                present,
                late,
                partial,
                absent,
                pending,
                attended,

                attendancePercentage: percentage,
                performance
            };
        });

        students.sort(
            (a, b) =>
                a.attendancePercentage - b.attendancePercentage
        );

        const totalStudents = students.length;

        const studentsWithData = students.filter(
            (item) => item.totalSessions > 0
        );

        const averageAttendance = studentsWithData.length > 0
            ? Number(
                (
                    studentsWithData.reduce(
                        (sum, item) =>
                            sum + item.attendancePercentage,
                        0
                    ) / studentsWithData.length
                ).toFixed(2)
            )
            : 0;

        const lowAttendance = students.filter(
            (item) =>
                item.totalSessions > 0 &&
                item.attendancePercentage < 75
        ).length;

        const excellentStudents = students.filter(
            (item) => item.performance === "Excellent"
        ).length;

        return res.status(200).json({
            success: true,

            overview: {
                totalStudents,
                averageAttendance,
                lowAttendance,
                excellentStudents
            },

            students
        });

    } catch (error) {
        console.error("Student performance error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate student performance analytics."
        });
    }
};


module.exports = {
    getClassAnalytics,
    getStudentPerformance
};