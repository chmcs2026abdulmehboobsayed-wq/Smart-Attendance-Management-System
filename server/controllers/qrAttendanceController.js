const crypto = require("crypto");

const AttendanceQRToken = require("../models/AttendanceQRToken");
const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Enrollment = require("../models/Enrollment");
const VerificationEvent = require("../models/VerificationEvent");

const sendNotification = require("../utils/notificationService");

const QR_VALIDITY_SECONDS = 25;

const hashToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

const logVerification = async ({
    studentId,
    sessionId,
    attendanceRecordId = null,
    eventType,
    status,
    message
}) => {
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
        console.error("QR verification logging error:", error.message);
    }
};

const emitToUser = (req, userId, event, data) => {
    const io = req.app.get("io");

    if (io && userId) {
        io.to(`user_${userId}`).emit(event, data);
    }
};

// GENERATE QR
const generateAttendanceQR = async (req, res) => {
    try {
        const { sessionId } = req.params;

        if (!sessionId) {
            return res.status(400).json({
                success: false,
                message: "Session ID is required."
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
                message: "Active attendance session not found."
            });
        }

        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = hashToken(rawToken);

        const expiresAt = new Date(
            Date.now() + QR_VALIDITY_SECONDS * 1000
        );

        await AttendanceQRToken.findOneAndUpdate(
            { sessionId: session._id },
            {
                sessionId: session._id,
                tokenHash,
                expiresAt,
                createdBy: req.user._id
            },
            {
                upsert: true,
                new: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        return res.status(200).json({
            success: true,
            token: rawToken,
            expiresAt,
            validitySeconds: QR_VALIDITY_SECONDS
        });

    } catch (error) {
        console.error("Generate QR error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate attendance QR."
        });
    }
};

// SCAN QR AND MARK ATTENDANCE
const scanAttendanceQR = async (req, res) => {
    try {
        const { token } = req.body;

        if (
            typeof token !== "string" ||
            token.length !== 64 ||
            !/^[a-f0-9]+$/i.test(token)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid QR code."
            });
        }

        const tokenHash = hashToken(token);

        const qrToken = await AttendanceQRToken.findOne({
            tokenHash,
            expiresAt: { $gt: new Date() }
        });

        if (!qrToken) {
            return res.status(400).json({
                success: false,
                message: "QR code is invalid or expired. Scan the latest QR."
            });
        }

        const session = await AttendanceSession.findOne({
            _id: qrToken.sessionId,
            status: "active"
        }).populate("subjectId", "name");

        if (!session) {
            return res.status(400).json({
                success: false,
                message: "This attendance session has ended."
            });
        }

        const enrollment = await Enrollment.findOne({
            studentId: req.user._id,
            classId: session.classId,
            status: "active"
        });

        if (!enrollment) {
            await logVerification({
                studentId: req.user._id,
                sessionId: session._id,
                eventType: "verification_failed",
                status: "failed",
                message: "Student is not enrolled in this class."
            });

            return res.status(403).json({
                success: false,
                message: "You are not enrolled in this class."
            });
        }

        const existingRecord = await AttendanceRecord.findOne({
            sessionId: session._id,
            studentId: req.user._id
        });

        if (existingRecord) {
            return res.status(409).json({
                success: false,
                message: "Your attendance is already marked."
            });
        }

        let attendance;

        try {
            attendance = await AttendanceRecord.create({
                sessionId: session._id,
                studentId: req.user._id,
                status: "present",
                markedAt: new Date()
            });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Your attendance is already marked."
                });
            }

            throw error;
        }

        await logVerification({
            studentId: req.user._id,
            sessionId: session._id,
            attendanceRecordId: attendance._id,
            eventType: "attendance_marked",
            status: "success",
            message: "Attendance marked through QR scan."
        });

        emitToUser(
            req,
            session.teacherId,
            "attendance_marked",
            {
                sessionId: session._id,
                attendance,
                student: {
                    _id: req.user._id,
                    name: req.user.name,
                    email: req.user.email
                }
            }
        );

        // Notify student about successful attendance.
        const io = req.app.get("io");

        await sendNotification(
            io,
            req.user._id,
            "Attendance Marked",
            `Your attendance for ${session.subjectId?.name || "the class"} has been recorded.`,
            "attendance",
            attendance._id
        );

        return res.status(201).json({
            success: true,
            message: "Attendance marked successfully!",
            attendance
        });

    } catch (error) {
        console.error("QR scan error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process QR attendance."
        });
    }
};

module.exports = {
    generateAttendanceQR,
    scanAttendanceQR
};