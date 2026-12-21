const AttendanceDispute = require("../models/AttendanceDispute");
const AttendanceRecord = require("../models/AttendanceRecord");
const AttendanceSession = require("../models/AttendanceSession");
const Subject = require("../models/Subject");
const AuditLog = require("../models/AuditLog");
const sendNotification = require("../utils/notificationService");

// STUDENT: CREATE DISPUTE
const createDispute = async (req, res) => {
    try {
        const { attendanceRecordId, requestedStatus, reason } = req.body;

        if (!attendanceRecordId || !requestedStatus || !reason) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        if (!["present", "partial", "absent"].includes(requestedStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid requested status."
            });
        }

        if (typeof reason !== "string" || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid reason."
            });
        }

        const record = await AttendanceRecord.findOne({
            _id: attendanceRecordId,
            studentId: req.user._id
        });

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        const existing = await AttendanceDispute.findOne({
            attendanceRecordId,
            studentId: req.user._id,
            status: "pending"
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "A dispute is already pending."
            });
        }

        const dispute = await AttendanceDispute.create({
            studentId: req.user._id,
            attendanceRecordId,
            requestedStatus,
            reason: reason.trim()
        });

        await AuditLog.create({
            performedBy: req.user._id,
            action: "ATTENDANCE_DISPUTE_CREATED",
            targetType: "AttendanceRecord",
            targetId: record._id,
            details: "Student submitted an attendance dispute."
        });

        return res.status(201).json({
            success: true,
            message: "Dispute submitted successfully.",
            dispute
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// STUDENT: MY DISPUTES
const getMyDisputes = async (req, res) => {
    try {
        const disputes = await AttendanceDispute.find({
            studentId: req.user._id
        })
            .populate("attendanceRecordId")
            .populate("reviewedBy", "name role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: disputes.length,
            disputes
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// TEACHER / ADMIN: GET DISPUTES
const getDisputes = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "teacher") {
            const subjects = await Subject.find({
                teacherId: req.user._id
            }).select("_id");

            const subjectIds = subjects.map(item => item._id);

            const sessions = await AttendanceSession.find({
                subjectId: { $in: subjectIds }
            }).select("_id");

            const sessionIds = sessions.map(item => item._id);

            const records = await AttendanceRecord.find({
                sessionId: { $in: sessionIds }
            }).select("_id");

            filter.attendanceRecordId = {
                $in: records.map(item => item._id)
            };
        }

        if (req.query.status) {
            if (!["pending", "approved", "rejected"].includes(req.query.status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid dispute status."
                });
            }

            filter.status = req.query.status;
        }

        const disputes = await AttendanceDispute.find(filter)
            .populate("studentId", "name email studentId")
            .populate("attendanceRecordId")
            .populate("reviewedBy", "name")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: disputes.length,
            disputes
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// TEACHER / ADMIN: REVIEW DISPUTE
const reviewDispute = async (req, res) => {
    try {
        const { disputeId } = req.params;
        const { decision, reviewerNote } = req.body;

        if (!["approved", "rejected"].includes(decision)) {
            return res.status(400).json({
                success: false,
                message: "Decision must be approved or rejected."
            });
        }

        if (
            reviewerNote !== undefined &&
            (typeof reviewerNote !== "string" || reviewerNote.length > 500)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid reviewer note."
            });
        }

        const dispute = await AttendanceDispute.findById(disputeId);

        if (!dispute) {
            return res.status(404).json({
                success: false,
                message: "Dispute not found."
            });
        }

        if (dispute.status !== "pending") {
            return res.status(409).json({
                success: false,
                message: "Dispute has already been reviewed."
            });
        }

        const record = await AttendanceRecord.findById(
            dispute.attendanceRecordId
        );

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        const session = await AttendanceSession.findById(record.sessionId);

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Attendance session not found."
            });
        }

        if (
            req.user.role === "teacher" &&
            session.teacherId.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot review this dispute."
            });
        }

        if (decision === "approved") {
            record.status = dispute.requestedStatus;
            await record.save();
        }

        dispute.status = decision;
        dispute.reviewedBy = req.user._id;
        dispute.reviewedAt = new Date();
        dispute.reviewerNote = reviewerNote || "";

        await dispute.save();

        await AuditLog.create({
            performedBy: req.user._id,
            action: `ATTENDANCE_DISPUTE_${decision.toUpperCase()}`,
            targetType: "AttendanceRecord",
            targetId: record._id,
            details: reviewerNote || `Dispute ${decision}.`
        });

        // Send notification to the student
        try {
            const io = req.app.get("io");

            const title = decision === "approved"
                ? "Attendance Correction Approved"
                : "Attendance Correction Rejected";

            const message = decision === "approved"
                ? `Your attendance correction request has been approved. Your attendance status is now ${dispute.requestedStatus}.`
                : `Your attendance correction request has been rejected.${reviewerNote ? ` Note: ${reviewerNote}` : ""}`;

            if (io) {
                await sendNotification(
                    io,
                    dispute.studentId,
                    title,
                    message,
                    "correction",
                    dispute._id
                );
            }
        } catch (notificationError) {
            console.error(
                "Correction notification error:",
                notificationError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: `Dispute ${decision} successfully.`,
            dispute
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN: AUDIT HISTORY
const getAuditHistory = async (req, res) => {
    try {
        const logs = await AuditLog.find()
            .populate("performedBy", "name email role")
            .sort({ createdAt: -1 })
            .limit(200);

        return res.status(200).json({
            success: true,
            count: logs.length,
            logs
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createDispute,
    getMyDisputes,
    getDisputes,
    reviewDispute,
    getAuditHistory
};