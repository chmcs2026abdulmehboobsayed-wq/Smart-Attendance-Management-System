const AttendanceDispute = require("../models/AttendanceDispute");
const AttendanceRecord = require("../models/AttendanceRecord");
const AttendanceSession = require("../models/AttendanceSession");
const AuditLog = require("../models/AuditLog");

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
                message: "Invalid requested attendance status."
            });
        }

        const attendanceRecord = await AttendanceRecord.findOne({
            _id: attendanceRecordId,
            studentId: req.user._id
        });

        if (!attendanceRecord) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        const existingDispute = await AttendanceDispute.findOne({
            attendanceRecordId,
            studentId: req.user._id,
            status: "pending"
        });

        if (existingDispute) {
            return res.status(409).json({
                success: false,
                message: "A pending correction request already exists."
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
            targetType: "AttendanceDispute",
            targetId: dispute._id,
            details: JSON.stringify({
                attendanceRecordId,
                requestedStatus
            })
        });

        return res.status(201).json({
            success: true,
            message: "Correction request submitted successfully.",
            dispute
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const getMyDisputes = async (req, res) => {
    try {
        const disputes = await AttendanceDispute.find({
            studentId: req.user._id
        })
            .populate("attendanceRecordId")
            .populate("reviewedBy", "name email")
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


const getDisputes = async (req, res) => {
    try {
        let disputes;

        if (req.user.role === "admin") {
            disputes = await AttendanceDispute.find()
                .populate("studentId", "name email studentId")
                .populate({
                    path: "attendanceRecordId",
                    populate: {
                        path: "sessionId",
                        populate: {
                            path: "subjectId",
                            select: "name code"
                        }
                    }
                })
                .sort({ createdAt: -1 });

        } else if (req.user.role === "teacher") {
            const sessions = await AttendanceSession.find({
                teacherId: req.user._id
            }).select("_id");

            const sessionIds = sessions.map(session => session._id);

            const records = await AttendanceRecord.find({
                sessionId: { $in: sessionIds }
            }).select("_id");

            const recordIds = records.map(record => record._id);

            disputes = await AttendanceDispute.find({
                attendanceRecordId: { $in: recordIds }
            })
                .populate("studentId", "name email studentId")
                .populate("attendanceRecordId")
                .sort({ createdAt: -1 });

        } else {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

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


const reviewDispute = async (req, res) => {
    try {
        const { decision, reviewerNote } = req.body;
        const { disputeId } = req.params;

        if (!["approved", "rejected"].includes(decision)) {
            return res.status(400).json({
                success: false,
                message: "Decision must be approved or rejected."
            });
        }

        const dispute = await AttendanceDispute.findById(disputeId);

        if (!dispute) {
            return res.status(404).json({
                success: false,
                message: "Correction request not found."
            });
        }

        if (dispute.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This request has already been reviewed."
            });
        }

        const attendanceRecord = await AttendanceRecord.findById(
            dispute.attendanceRecordId
        );

        if (!attendanceRecord) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        const session = await AttendanceSession.findById(
            attendanceRecord.sessionId
        );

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
                message: "You cannot review this correction request."
            });
        }

        if (decision === "approved") {
            attendanceRecord.status = dispute.requestedStatus;
            await attendanceRecord.save();
        }

        dispute.status = decision;
        dispute.reviewedBy = req.user._id;
        dispute.reviewedAt = new Date();
        dispute.reviewerNote = reviewerNote || "";

        await dispute.save();

        await AuditLog.create({
            performedBy: req.user._id,
            action: `ATTENDANCE_DISPUTE_${decision.toUpperCase()}`,
            targetType: "AttendanceDispute",
            targetId: dispute._id,
            details: JSON.stringify({
                studentId: dispute.studentId,
                attendanceRecordId: dispute.attendanceRecordId,
                decision,
                reviewerNote: reviewerNote || ""
            })
        });

        return res.status(200).json({
            success: true,
            message: `Correction request ${decision} successfully.`,
            dispute,
            updatedAttendance: attendanceRecord
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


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