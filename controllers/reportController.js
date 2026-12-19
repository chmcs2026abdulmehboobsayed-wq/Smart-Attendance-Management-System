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

        const sessions = await AttendanceSession.find(sessionFilter);

        const sessionIds = sessions.map(session => session._id);

        const records = await AttendanceRecord.find({
            sessionId: { $in: sessionIds }
        });

        const totalSessions = sessions.length;
        const totalRecords = records.length;

        const present = records.filter(
            record => record.status === "present"
        ).length;

        const partial = records.filter(
            record => record.status === "partial"
        ).length;

        const absent = records.filter(
            record => record.status === "absent"
        ).length;

        const pendingReview = records.filter(
            record => record.status === "pending_review"
        ).length;

        const attendanceRate = totalRecords
            ? Number(
                ((present + partial) / totalRecords * 100).toFixed(2)
            )
            : 0;

        return res.status(200).json({
            success: true,
            overview: {
                totalSessions,
                totalRecords,
                present,
                partial,
                absent,
                pendingReview,
                attendanceRate
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ATTENDANCE REPORT
const getAttendanceReport = async (req, res) => {
    try {
        const { subjectId, startDate, endDate } = req.query;

        const sessionFilter = {};

        if (subjectId && !mongoose.Types.ObjectId.isValid(subjectId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subject ID."
            });
        }

        if (req.user.role === "teacher") {
            sessionFilter.teacherId = req.user._id;

            const assignedSubjectIds =
                await getTeacherSubjectIds(req.user._id);

            if (subjectId) {
                const allowed = assignedSubjectIds.some(
                    id => id === subjectId
                );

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

        if (startDate || endDate) {
            sessionFilter.startTime = {};

            if (startDate) {
                const start = new Date(startDate);

                if (Number.isNaN(start.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date."
                    });
                }

                sessionFilter.startTime.$gte = start;
            }

            if (endDate) {
                const end = new Date(endDate);

                if (Number.isNaN(end.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid end date."
                    });
                }

                end.setHours(23, 59, 59, 999);

                sessionFilter.startTime.$lte = end;
            }

            if (
                startDate &&
                endDate &&
                new Date(startDate) > new Date(endDate)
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
            .sort({ startTime: -1 });

        const sessionIds = sessions.map(session => session._id);

        const records = await AttendanceRecord.find({
            sessionId: { $in: sessionIds }
        })
            .populate("studentId", "name email studentId");

        return res.status(200).json({
            success: true,
            totalSessions: sessions.length,
            totalRecords: records.length,
            sessions,
            records
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// CLASS-WISE REPORT
const getClassReport = async (req, res) => {
    try {
        const { classId } = req.params;

        // Invalid Class ID validation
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

        const subjectIds = subjects.map(subject => subject._id);

        const sessionFilter = {
            classId,
            subjectId: { $in: subjectIds }
        };

        if (req.user.role === "teacher") {
            sessionFilter.teacherId = req.user._id;
        }

        const sessions = await AttendanceSession.find(sessionFilter);

        const sessionIds = sessions.map(session => session._id);

        const records = await AttendanceRecord.find({
            sessionId: { $in: sessionIds }
        });

        const report = subjects.map(subject => {
            const subjectSessions = sessions.filter(
                session =>
                    String(session.subjectId) === String(subject._id)
            );

            const subjectSessionIds = subjectSessions.map(
                session => String(session._id)
            );

            const subjectRecords = records.filter(
                record =>
                    subjectSessionIds.includes(
                        String(record.sessionId)
                    )
            );

            const total = subjectRecords.length;

            const present = subjectRecords.filter(
                record => record.status === "present"
            ).length;

            const partial = subjectRecords.filter(
                record => record.status === "partial"
            ).length;

            const absent = subjectRecords.filter(
                record => record.status === "absent"
            ).length;

            const pendingReview = subjectRecords.filter(
                record => record.status === "pending_review"
            ).length;

            return {
                subject: subject.name,
                code: subject.code,
                totalSessions: subjectSessions.length,
                totalRecords: total,
                present,
                partial,
                absent,
                pendingReview,
                attendanceRate: total
                    ? Number(
                        ((present + partial) / total * 100).toFixed(2)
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
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    getOverview,
    getAttendanceReport,
    getClassReport
};