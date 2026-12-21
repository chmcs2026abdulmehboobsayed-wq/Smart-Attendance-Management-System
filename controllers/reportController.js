const mongoose = require("mongoose");

const AttendanceRecord = require("../models/AttendanceRecord");
const AttendanceSession = require("../models/AttendanceSession");
const Subject = require("../models/Subject");
const TeacherAssignment = require("../models/TeacherAssignment");

const getTeacherSubjectIds = async (teacherId) => {
    const assignments = await TeacherAssignment.find({
        teacherId,
        isActive: true
    }).select("subjectId");

    const assignedIds = assignments.map(item =>
        item.subjectId.toString()
    );

    const legacySubjects = await Subject.find({
        teacherId,
        isActive: true
    }).select("_id");

    const legacyIds = legacySubjects.map(item =>
        item._id.toString()
    );

    return [...new Set([...assignedIds, ...legacyIds])];
};


// ADMIN / TEACHER OVERVIEW
const getOverview = async (req, res) => {
    try {
        const sessionFilter = {};

        if (req.user.role === "teacher") {
            sessionFilter.teacherId = req.user._id;
        }

        const sessions = await AttendanceSession.find(sessionFilter)
            .select("_id");

        const sessionIds = sessions.map(item => item._id);

        const records = await AttendanceRecord.find({
            sessionId: { $in: sessionIds }
        }).select("status");

        const count = (status) =>
            records.filter(item => item.status === status).length;

        const present = count("present");
        const late = count("late");
        const partial = count("partial");
        const absent = count("absent");
        const pendingReview = count("pending_review");

        const totalRecords = records.length;

        const attendanceRate = totalRecords
            ? Number(
                (
                    ((present + late + partial) / totalRecords) * 100
                ).toFixed(2)
            )
            : 0;

        return res.status(200).json({
            success: true,
            overview: {
                totalSessions: sessions.length,
                totalRecords,
                present,
                late,
                partial,
                absent,
                pendingReview,
                attendanceRate
            }
        });

    } catch (error) {
        console.error("Report overview error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load report overview."
        });
    }
};


// ADVANCED ATTENDANCE REPORT
const getAttendanceReport = async (req, res) => {
    try {
        const {
            subjectId,
            classId,
            startDate,
            endDate,
            status
        } = req.query;

        const sessionFilter = {};

        // Validate IDs
        if (
            subjectId &&
            !mongoose.Types.ObjectId.isValid(subjectId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid subject ID."
            });
        }

        if (
            classId &&
            !mongoose.Types.ObjectId.isValid(classId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID."
            });
        }

        const allowedStatuses = [
            "present",
            "late",
            "partial",
            "absent",
            "pending_review"
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance status."
            });
        }

        // Teacher access restriction
        if (req.user.role === "teacher") {
            sessionFilter.teacherId = req.user._id;

            const assignedSubjectIds =
                await getTeacherSubjectIds(req.user._id);

            if (subjectId) {
                const allowed = assignedSubjectIds.includes(subjectId);

                if (!allowed) {
                    return res.status(403).json({
                        success: false,
                        message: "You are not assigned to this subject."
                    });
                }
            } else {
                sessionFilter.subjectId = {
                    $in: assignedSubjectIds
                };
            }
        }

        if (subjectId) {
            const subject = await Subject.findById(subjectId);

            if (!subject) {
                return res.status(404).json({
                    success: false,
                    message: "Subject not found."
                });
            }

            sessionFilter.subjectId = subjectId;
        }

        if (classId) {
            sessionFilter.classId = classId;
        }

        // Date filtering
        if (startDate || endDate) {
            sessionFilter.startTime = {};

            if (startDate) {
                const start = new Date(`${startDate}T00:00:00`);

                if (Number.isNaN(start.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date."
                    });
                }

                sessionFilter.startTime.$gte = start;
            }

            if (endDate) {
                const end = new Date(`${endDate}T23:59:59.999`);

                if (Number.isNaN(end.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid end date."
                    });
                }

                sessionFilter.startTime.$lte = end;
            }

            if (
                startDate &&
                endDate &&
                new Date(`${startDate}T00:00:00`) >
                new Date(`${endDate}T23:59:59.999`)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Start date cannot be after end date."
                });
            }
        }

        const sessions = await AttendanceSession.find(sessionFilter)
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .populate("teacherId", "name email")
            .sort({ startTime: -1 })
            .lean();

        const sessionIds = sessions.map(item => item._id);

        const recordFilter = {
            sessionId: { $in: sessionIds }
        };

        if (status) {
            recordFilter.status = status;
        }

        const records = await AttendanceRecord.find(recordFilter)
            .populate("studentId", "name email studentId")
            .sort({ createdAt: -1 })
            .lean();

        const count = (value) =>
            records.filter(item => item.status === value).length;

        const present = count("present");
        const late = count("late");
        const partial = count("partial");
        const absent = count("absent");
        const pendingReview = count("pending_review");

        const totalRecords = records.length;

        const attendanceRate = totalRecords
            ? Number(
                (
                    ((present + late + partial) / totalRecords) * 100
                ).toFixed(2)
            )
            : 0;

        return res.status(200).json({
            success: true,

            summary: {
                totalSessions: sessions.length,
                totalRecords,
                present,
                late,
                partial,
                absent,
                pendingReview,
                attendanceRate
            },

            totalSessions: sessions.length,
            totalRecords,
            sessions,
            records
        });

    } catch (error) {
        console.error("Attendance report error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate attendance report."
        });
    }
};


// CLASS-WISE REPORT
const getClassReport = async (req, res) => {
    try {
        const { classId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(classId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID."
            });
        }

        const subjectFilter = {
            classId,
            isActive: true
        };

        if (req.user.role === "teacher") {
            const assignedSubjectIds =
                await getTeacherSubjectIds(req.user._id);

            subjectFilter._id = {
                $in: assignedSubjectIds
            };
        }

        const subjects = await Subject.find(subjectFilter);

        const subjectIds = subjects.map(item => item._id);

        const sessionFilter = {
            classId,
            subjectId: { $in: subjectIds }
        };

        if (req.user.role === "teacher") {
            sessionFilter.teacherId = req.user._id;
        }

        const sessions = await AttendanceSession.find(sessionFilter);

        const sessionIds = sessions.map(item => item._id);

        const records = await AttendanceRecord.find({
            sessionId: { $in: sessionIds }
        });

        const report = subjects.map(subject => {
            const subjectSessions = sessions.filter(
                session =>
                    String(session.subjectId) === String(subject._id)
            );

            const subjectSessionIds = subjectSessions.map(
                item => String(item._id)
            );

            const subjectRecords = records.filter(
                record =>
                    subjectSessionIds.includes(
                        String(record.sessionId)
                    )
            );

            const count = (status) =>
                subjectRecords.filter(
                    record => record.status === status
                ).length;

            const present = count("present");
            const late = count("late");
            const partial = count("partial");
            const absent = count("absent");
            const pendingReview = count("pending_review");

            const total = subjectRecords.length;

            return {
                subject: subject.name,
                code: subject.code,
                totalSessions: subjectSessions.length,
                totalRecords: total,
                present,
                late,
                partial,
                absent,
                pendingReview,

                attendanceRate: total
                    ? Number(
                        (
                            ((present + late + partial) / total) * 100
                        ).toFixed(2)
                    )
                    : 0
            };
        });

        return res.status(200).json({
            success: true,
            classId,
            report
        });

    } catch (error) {
        console.error("Class report error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate class report."
        });
    }
};


module.exports = {
    getOverview,
    getAttendanceReport,
    getClassReport
};