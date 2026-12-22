const mongoose = require("mongoose");

const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Enrollment = require("../models/Enrollment");
const TeacherAssignment = require("../models/TeacherAssignment");
const VerificationEvent = require("../models/VerificationEvent");

// ============================================
// VERIFICATION EVENT LOGGER
// ============================================

const logVerification = async (
    studentId,
    sessionId,
    attendanceRecordId,
    eventType,
    status,
    message
) => {
    try {
        await VerificationEvent.create({
            studentId,
            sessionId,
            attendanceRecordId,
            eventType,
            status,
            message
        });
    } catch (error) {
        console.error(
            "Verification event logging failed:",
            error.message
        );
    }
};

// ============================================
// ATTENDANCE SUMMARY HELPER
// ============================================

const createAttendanceSummary = (records, totalStudents) => {
    const summary = {
        totalStudents,
        marked: records.length,
        notMarked: Math.max(0, totalStudents - records.length),
        present: 0,
        late: 0,
        partial: 0,
        absent: 0,
        pendingReview: 0
    };

    for (const record of records) {
        switch (record.status) {
            case "present":
                summary.present++;
                break;

            case "late":
                summary.late++;
                break;

            case "partial":
                summary.partial++;
                break;

            case "absent":
                summary.absent++;
                break;

            case "pending_review":
                summary.pendingReview++;
                break;
        }
    }

    return summary;
};

// ============================================
// TEACHER: START LECTURE
// ============================================

const startSession = async (req, res) => {
    try {
        const {
            subjectId,
            lectureTitle,
            topic,
            checkInIntervalMinutes
        } = req.body;

        if (!mongoose.isValidObjectId(subjectId)) {
            return res.status(400).json({
                success: false,
                message: "Valid subject ID is required."
            });
        }

        const title = String(
            lectureTitle || "Class Lecture"
        ).trim();

        const lectureTopic = String(
            topic || ""
        ).trim();

        if (!title || title.length > 120) {
            return res.status(400).json({
                success: false,
                message: "Lecture title must be between 1 and 120 characters."
            });
        }

        if (lectureTopic.length > 300) {
            return res.status(400).json({
                success: false,
                message: "Topic cannot exceed 300 characters."
            });
        }

        const interval = Number(
            checkInIntervalMinutes || 15
        );

        if (
            !Number.isInteger(interval) ||
            interval < 5 ||
            interval > 60
        ) {
            return res.status(400).json({
                success: false,
                message: "Check-in interval must be between 5 and 60 minutes."
            });
        }

        const subject = await Subject.findOne({
            _id: subjectId,
            isActive: true
        });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Active subject not found."
            });
        }

        const assignment = await TeacherAssignment.findOne({
            teacherId: req.user._id,
            subjectId,
            isActive: true
        });

        const directlyAssigned =
            String(subject.teacherId) === String(req.user._id);

        if (!assignment && !directlyAssigned) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this subject."
            });
        }

        const classData = await Class.findOne({
            _id: subject.classId,
            isActive: true
        });

        if (!classData) {
            return res.status(404).json({
                success: false,
                message: "Active class not found."
            });
        }

        const existingSession = await AttendanceSession.findOne({
            subjectId,
            classId: subject.classId,
            status: "active"
        });

        if (existingSession) {
            return res.status(409).json({
                success: false,
                message: "An attendance session is already active.",
                session: existingSession
            });
        }

        const session = await AttendanceSession.create({
            subjectId,
            classId: subject.classId,
            teacherId: req.user._id,
            lectureTitle: title,
            topic: lectureTopic,
            checkInIntervalMinutes: interval,
            startTime: new Date(),
            status: "active"
        });

        const populatedSession =
            await AttendanceSession.findById(session._id)
                .populate("subjectId", "name code")
                .populate("classId", "name section");

        return res.status(201).json({
            success: true,
            message: "Lecture started successfully.",
            session: populatedSession
        });

    } catch (error) {
        console.error("Start session error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to start lecture."
        });
    }
};

// ============================================
// STUDENT: MARK ATTENDANCE
// ============================================

const markAttendance = async (req, res) => {
    try {
        const { sessionId } = req.body;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Valid session ID is required."
            });
        }

        const session = await AttendanceSession.findOne({
            _id: sessionId,
            status: "active"
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Active session not found."
            });
        }

        const enrollment = await Enrollment.findOne({
            studentId: req.user._id,
            classId: session.classId,
            status: "active"
        });

        if (!enrollment) {
            await logVerification(
                req.user._id,
                sessionId,
                null,
                "verification_failed",
                "failed",
                "Student is not enrolled in this class."
            );

            return res.status(403).json({
                success: false,
                message: "You are not enrolled in this class."
            });
        }

        const existing = await AttendanceRecord.findOne({
            sessionId,
            studentId: req.user._id
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Attendance has already been marked.",
                attendance: existing
            });
        }

        const record = await AttendanceRecord.create({
            sessionId,
            studentId: req.user._id,
            status: "present",
            markedAt: new Date()
        });

        await logVerification(
            req.user._id,
            sessionId,
            record._id,
            "attendance_marked",
            "success",
            "Attendance marked successfully."
        );

        const io = req.app.get("io");

        if (io) {
            io.to(`user_${session.teacherId}`).emit(
                "attendance_marked",
                {
                    sessionId: String(session._id),
                    attendance: record
                }
            );
        }

        return res.status(201).json({
            success: true,
            message: "Attendance marked successfully.",
            attendance: record
        });

    } catch (error) {
        console.error("Mark attendance error:", error);

        return res.status(
            error.code === 11000 ? 409 : 500
        ).json({
            success: false,
            message:
                error.code === 11000
                    ? "Attendance has already been marked."
                    : error.message
        });
    }
};

// ============================================
// STUDENT: PERIODIC CHECK-IN
// ============================================

const checkIn = async (req, res) => {
    try {
        const { sessionId } = req.body;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Valid session ID is required."
            });
        }

        const session = await AttendanceSession.findOne({
            _id: sessionId,
            status: "active"
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Active session not found."
            });
        }

        const enrollment = await Enrollment.findOne({
            studentId: req.user._id,
            classId: session.classId,
            status: "active"
        });

        if (!enrollment) {
            return res.status(403).json({
                success: false,
                message: "You are not enrolled in this class."
            });
        }

        const record = await AttendanceRecord.findOne({
            sessionId,
            studentId: req.user._id
        });

        if (!record) {
            return res.status(400).json({
                success: false,
                message: "Mark your attendance before checking in."
            });
        }

        const now = new Date();

        const elapsedMinutes =
            (now.getTime() - new Date(session.startTime).getTime()) /
            60000;

        const interval = Math.max(
            1,
            Number(session.checkInIntervalMinutes) || 15
        );

        const currentSlot = Math.floor(
            elapsedMinutes / interval
        );

        if (currentSlot < 1) {
            return res.status(400).json({
                success: false,
                message: "Your first check-in is not due yet."
            });
        }

        const alreadyCheckedIn = record.checkIns.some(
            item => item.slot === currentSlot
        );

        if (alreadyCheckedIn) {
            return res.status(409).json({
                success: false,
                message: "You have already completed this check-in."
            });
        }

        record.checkIns.push({
            slot: currentSlot,
            checkedInAt: now
        });

        record.totalCompletedCheckIns =
            record.checkIns.length;

        await record.save();

        await logVerification(
            req.user._id,
            sessionId,
            record._id,
            "check_in",
            "success",
            `Check-in completed for slot ${currentSlot}.`
        );

        return res.status(200).json({
            success: true,
            message: "Check-in completed successfully.",
            attendance: record
        });

    } catch (error) {
        console.error("Check-in error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// TEACHER: LIVE ATTENDANCE
// ============================================

const getLiveAttendance = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID."
            });
        }

        const session = await AttendanceSession.findOne({
            _id: sessionId,
            teacherId: req.user._id
        })
            .populate("subjectId", "name code")
            .populate("classId", "name section");

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Session not found."
            });
        }

        const classId = session.classId._id || session.classId;

        const [records, totalStudents] = await Promise.all([
            AttendanceRecord.find({
                sessionId: session._id
            })
                .populate("studentId", "name email studentId")
                .sort({ markedAt: -1 }),

            Enrollment.countDocuments({
                classId,
                status: "active"
            })
        ]);

        const summary = createAttendanceSummary(
            records,
            totalStudents
        );

        return res.status(200).json({
            success: true,
            session,
            summary,
            attendance: records
        });

    } catch (error) {
        console.error("Live attendance error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// TEACHER: END LECTURE
// ============================================

const endSession = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID."
            });
        }

        const session = await AttendanceSession.findOne({
            _id: sessionId,
            teacherId: req.user._id,
            status: "active"
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Active session not found."
            });
        }

        const endTime = new Date();

        const elapsedMinutes = Math.max(
            0,
            (
                endTime.getTime() -
                new Date(session.startTime).getTime()
            ) / 60000
        );

        const interval = Math.max(
            1,
            Number(session.checkInIntervalMinutes) || 15
        );

        const expectedCheckIns = Math.floor(
            elapsedMinutes / interval
        );

        const enrollments = await Enrollment.find({
            classId: session.classId,
            status: "active"
        }).select("studentId");

        const records = await AttendanceRecord.find({
            sessionId: session._id
        });

        const markedIds = new Set(
            records.map(record => String(record.studentId))
        );

        // CREATE ABSENT RECORDS FOR STUDENTS WHO DID NOT MARK

        const missingRecords = enrollments
            .filter(item =>
                !markedIds.has(String(item.studentId))
            )
            .map(item => ({
                sessionId: session._id,
                studentId: item.studentId,
                status: "absent",
                totalExpectedCheckIns: expectedCheckIns,
                totalCompletedCheckIns: 0
            }));

        if (missingRecords.length > 0) {
            await AttendanceRecord.insertMany(
                missingRecords,
                { ordered: false }
            );
        }

        // FINALIZE EXISTING ATTENDANCE RECORDS

        for (const record of records) {
            record.totalExpectedCheckIns = expectedCheckIns;

            record.totalCompletedCheckIns =
                record.checkIns.length;

            // Preserve pending-review records.
            if (record.status === "pending_review") {
                await record.save();
                continue;
            }

            // Preserve late status.
            if (record.status === "late") {
                await record.save();
                continue;
            }

            if (expectedCheckIns === 0) {
                record.status = "present";
            } else if (
                record.totalCompletedCheckIns >= expectedCheckIns
            ) {
                record.status = "present";
            } else {
                record.status = "partial";
            }

            await record.save();
        }

        // END SESSION

        session.endTime = endTime;
        session.status = "ended";

        await session.save();

        // FETCH FINAL RECORDS

        const finalRecords = await AttendanceRecord.find({
            sessionId: session._id
        })
            .populate("studentId", "name email studentId")
            .sort({ markedAt: -1 });

        const summary = createAttendanceSummary(
            finalRecords,
            enrollments.length
        );

        // NOTIFY TEACHER FRONTEND

        const io = req.app.get("io");

        if (io) {
            io.to(`user_${session.teacherId}`).emit(
                "session_ended",
                {
                    sessionId: String(session._id),
                    summary
                }
            );
        }

        return res.status(200).json({
            success: true,
            message: "Attendance session ended successfully.",
            session,
            attendance: finalRecords,
            summary
        });

    } catch (error) {
        console.error("End session error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// STUDENT: MY ATTENDANCE HISTORY
// ============================================

const getMyAttendance = async (req, res) => {
    try {
        const records = await AttendanceRecord.find({
            studentId: req.user._id
        })
            .populate({
                path: "sessionId",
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
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: records.length,
            attendance: records
        });

    } catch (error) {
        console.error(
            "Student attendance history error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// TEACHER: LECTURE HISTORY
// ============================================

const getTeacherSessionHistory = async (req, res) => {
    try {
        const page = Math.max(
            1,
            Number.parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            50,
            Math.max(
                1,
                Number.parseInt(req.query.limit, 10) || 10
            )
        );

        const skip = (page - 1) * limit;

        const filter = {
            teacherId: req.user._id,
            status: "ended"
        };

        const [sessions, total] = await Promise.all([
            AttendanceSession.find(filter)
                .populate("subjectId", "name code")
                .populate("classId", "name section")
                .sort({ startTime: -1 })
                .skip(skip)
                .limit(limit),

            AttendanceSession.countDocuments(filter)
        ]);

        const sessionIds = sessions.map(
            session => session._id
        );

        const records = await AttendanceRecord.find({
            sessionId: { $in: sessionIds }
        }).select("sessionId status");

        const summaryMap = new Map();

        for (const record of records) {
            const key = String(record.sessionId);

            if (!summaryMap.has(key)) {
                summaryMap.set(key, {
                    total: 0,
                    present: 0,
                    late: 0,
                    partial: 0,
                    absent: 0,
                    pendingReview: 0
                });
            }

            const summary = summaryMap.get(key);

            summary.total++;

            switch (record.status) {
                case "present":
                    summary.present++;
                    break;

                case "late":
                    summary.late++;
                    break;

                case "partial":
                    summary.partial++;
                    break;

                case "absent":
                    summary.absent++;
                    break;

                case "pending_review":
                    summary.pendingReview++;
                    break;
            }
        }

        const history = sessions.map(session => ({
            ...session.toObject(),

            summary: summaryMap.get(String(session._id)) || {
                total: 0,
                present: 0,
                late: 0,
                partial: 0,
                absent: 0,
                pendingReview: 0
            }
        }));

        const pagination = {
            total,
            page,
            currentPage: page,
            limit,
            totalPages: Math.ceil(total / limit)
        };

        return res.status(200).json({
            success: true,
            sessions: history,
            history,
            pagination
        });

    } catch (error) {
        console.error("Teacher session history error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ============================================
// EXPORTS
// ============================================

module.exports = {
    startSession,
    markAttendance,
    checkIn,
    getLiveAttendance,
    endSession,
    getMyAttendance,
    getTeacherSessionHistory
};