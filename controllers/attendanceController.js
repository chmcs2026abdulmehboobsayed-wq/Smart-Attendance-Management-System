const mongoose = require("mongoose");

const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Enrollment = require("../models/Enrollment");
const TeacherAssignment = require("../models/TeacherAssignment");
const VerificationEvent = require("../models/VerificationEvent");

const emitToUser = (req, userId, event, data) => {
    const io = req.app.get("io");

    if (io && userId) {
        io.to(`user_${userId}`).emit(event, data);
    }
};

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

// ==========================================
// START ATTENDANCE SESSION
// ==========================================

const startSession = async (req, res) => {
    try {
        const { subjectId, checkInIntervalMinutes } = req.body;

        if (!subjectId || !mongoose.isValidObjectId(subjectId)) {
            return res.status(400).json({
                success: false,
                message: "Valid subject ID is required."
            });
        }

        const interval = Number(checkInIntervalMinutes || 15);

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
            subjectId: subject._id,
            classId: subject.classId,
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

        // Prevent another active session for this subject and class.
        const existing = await AttendanceSession.findOne({
            subjectId: subject._id,
            classId: subject.classId,
            status: "active"
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "An attendance session is already active."
            });
        }

        const session = await AttendanceSession.create({
            subjectId: subject._id,
            classId: subject.classId,
            teacherId: req.user._id,
            checkInIntervalMinutes: interval
        });

        const enrollments = await Enrollment.find({
            classId: subject.classId,
            status: "active"
        }).select("studentId");

        const sessionData = {
            sessionId: session._id,
            subjectId: subject._id,
            subjectName: subject.name,
            classId: classData._id,
            teacherName: req.user.name,
            startTime: session.startTime,
            checkInIntervalMinutes: interval
        };

        enrollments.forEach((enrollment) => {
            emitToUser(
                req,
                enrollment.studentId,
                "session_started",
                sessionData
            );
        });

        return res.status(201).json({
            success: true,
            message: "Attendance session started successfully.",
            session
        });

    } catch (error) {
        console.error("Start session error:", error);

        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "An attendance session already exists."
                : "Unable to start attendance session."
        });
    }
};


// ==========================================
// MARK ATTENDANCE
// ==========================================

const markAttendance = async (req, res) => {
    try {
        const { sessionId } = req.body;

        if (
            !sessionId ||
            !mongoose.isValidObjectId(sessionId)
        ) {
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

        emitToUser(
            req,
            session.teacherId,
            "attendance_marked",
            {
                sessionId,
                attendance: record,
                student: {
                    _id: req.user._id,
                    name: req.user.name,
                    email: req.user.email
                }
            }
        );

        return res.status(201).json({
            success: true,
            message: "Attendance marked successfully.",
            attendance: record
        });

    } catch (error) {
        console.error("Mark attendance error:", error);

        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Attendance has already been marked."
                : "Unable to mark attendance."
        });
    }
};


// ==========================================
// PERIODIC STUDENT CHECK-IN
// ==========================================

const checkIn = async (req, res) => {
    try {
        const { sessionId } = req.body;

        if (
            !sessionId ||
            !mongoose.isValidObjectId(sessionId)
        ) {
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
            (now.getTime() - session.startTime.getTime()) / 60000;

        const currentSlot = Math.floor(
            elapsedMinutes / session.checkInIntervalMinutes
        );

        if (currentSlot < 1) {
            return res.status(400).json({
                success: false,
                message: "Your first check-in is not due yet."
            });
        }

        // Atomic update prevents duplicate check-ins
        // when multiple requests arrive simultaneously.
        const updatedRecord = await AttendanceRecord.findOneAndUpdate(
            {
                _id: record._id,
                sessionId,
                studentId: req.user._id,
                "checkIns.slot": { $ne: currentSlot }
            },
            {
                $push: {
                    checkIns: {
                        slot: currentSlot,
                        checkedInAt: now
                    }
                },
                $inc: {
                    totalCompletedCheckIns: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRecord) {
            return res.status(409).json({
                success: false,
                message: "You have already completed this check-in."
            });
        }

        await logVerification(
            req.user._id,
            sessionId,
            updatedRecord._id,
            "check_in",
            "success",
            `Check-in completed for slot ${currentSlot}.`
        );

        emitToUser(
            req,
            session.teacherId,
            "attendance_check_in",
            {
                sessionId,
                studentId: req.user._id,
                studentName: req.user.name,
                slot: currentSlot,
                totalCompletedCheckIns:
                    updatedRecord.totalCompletedCheckIns
            }
        );

        return res.status(200).json({
            success: true,
            message: "Check-in completed successfully.",
            attendance: updatedRecord
        });

    } catch (error) {
        console.error("Check-in error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete check-in."
        });
    }
};


// ==========================================
// GET LIVE ATTENDANCE
// ==========================================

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

        const [records, totalStudents] = await Promise.all([
            AttendanceRecord.find({
                sessionId: session._id
            }).populate(
                "studentId",
                "name email studentId"
            ),

            Enrollment.countDocuments({
                classId: session.classId._id,
                status: "active"
            })
        ]);

        return res.status(200).json({
            success: true,
            session,
            summary: {
                totalStudents,
                marked: records.length,
                notMarked: Math.max(
                    0,
                    totalStudents - records.length
                )
            },
            attendance: records
        });

    } catch (error) {
        console.error("Live attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load live attendance."
        });
    }
};


// ==========================================
// END ATTENDANCE SESSION
// ==========================================

const endSession = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID."
            });
        }

        let session = await AttendanceSession.findOne({
            _id: sessionId,
            teacherId: req.user._id
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Session not found."
            });
        }

        // Preserve the original end time on retries.
        if (session.status === "active") {
            session.endTime = new Date();
            session.status = "ended";
            await session.save();
        }

        const endTime = session.endTime || new Date();

        const elapsedMinutes = Math.max(
            0,
            (endTime.getTime() - session.startTime.getTime()) / 60000
        );

        const expectedCheckIns = Math.floor(
            elapsedMinutes / session.checkInIntervalMinutes
        );

        const enrollments = await Enrollment.find({
            classId: session.classId,
            status: "active"
        }).select("studentId");

        // Create absent records for students who never marked attendance.
        const existingRecords = await AttendanceRecord.find({
            sessionId: session._id
        }).select("studentId");

        const markedIds = new Set(
            existingRecords.map(
                (record) => String(record.studentId)
            )
        );

        const missingRecords = enrollments
            .filter(
                (item) => !markedIds.has(String(item.studentId))
            )
            .map((item) => ({
                sessionId: session._id,
                studentId: item.studentId,
                status: "absent",
                totalExpectedCheckIns: expectedCheckIns,
                totalCompletedCheckIns: 0
            }));

        if (missingRecords.length > 0) {
            try {
                await AttendanceRecord.insertMany(
                    missingRecords,
                    { ordered: false }
                );
            } catch (insertError) {
                // Ignore duplicate-key conflicts during retry.
                if (insertError.code !== 11000 &&
                    !insertError.writeErrors) {
                    throw insertError;
                }
            }
        }

        // Recalculate all records. Pending disputes remain unchanged.
        const allRecords = await AttendanceRecord.find({
            sessionId: session._id
        });

        for (const record of allRecords) {
            record.totalExpectedCheckIns = expectedCheckIns;
            record.totalCompletedCheckIns = record.checkIns.length;

            if (record.status !== "pending_review" &&
                record.status !== "absent") {
                record.status =
                    record.totalCompletedCheckIns >= expectedCheckIns
                        ? "present"
                        : "partial";
            }

            await record.save();
        }

        const finalRecords = await AttendanceRecord.find({
            sessionId: session._id
        }).populate(
            "studentId",
            "name email studentId"
        );

        const endData = {
            sessionId: session._id,
            subjectId: session.subjectId,
            endTime,
            message: "Attendance session has ended."
        };

        enrollments.forEach((enrollment) => {
            emitToUser(
                req,
                enrollment.studentId,
                "session_ended",
                endData
            );
        });

        emitToUser(
            req,
            session.teacherId,
            "session_ended",
            endData
        );

        return res.status(200).json({
            success: true,
            message: "Attendance session ended successfully.",
            session,
            attendance: finalRecords
        });

    } catch (error) {
        console.error("End session error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to finalize attendance session."
        });
    }
};


// ==========================================
// STUDENT ATTENDANCE HISTORY
// ==========================================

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
        console.error("Student attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load attendance history."
        });
    }
};


module.exports = {
    startSession,
    markAttendance,
    checkIn,
    getLiveAttendance,
    endSession,
    getMyAttendance
};