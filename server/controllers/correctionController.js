const mongoose = require("mongoose");

const AttendanceDispute = require("../models/AttendanceDispute");
const AttendanceRecord = require("../models/AttendanceRecord");
const AttendanceSession = require("../models/AttendanceSession");
const Subject = require("../models/Subject");
const TeacherAssignment = require("../models/TeacherAssignment");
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

        if (!mongoose.isValidObjectId(attendanceRecordId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance record ID."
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
        console.error("Create dispute error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit attendance dispute."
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
        console.error("Get my disputes error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load your disputes."
        });
    }
};


// TEACHER / ADMIN: GET DISPUTES
const getDisputes = async (req, res) => {
    try {
        const filter = {};

        // TEACHER: Only show disputes from assigned subjects.
        if (req.user.role === "teacher") {

            // New assignment system
            const assignments = await TeacherAssignment.find({
                teacherId: req.user._id,
                isActive: true
            }).select("subjectId");

            // Legacy assignment system
            const legacySubjects = await Subject.find({
                teacherId: req.user._id,
                isActive: true
            }).select("_id");

            // Combine both assignment sources
            const subjectIds = [
                ...new Set([
                    ...assignments.map(item => String(item.subjectId)),
                    ...legacySubjects.map(item => String(item._id))
                ])
            ];

            if (subjectIds.length === 0) {
                return res.status(200).json({
                    success: true,
                    count: 0,
                    disputes: []
                });
            }

            const sessions = await AttendanceSession.find({
                subjectId: { $in: subjectIds }
            }).select("_id");

            const sessionIds = sessions.map(item => item._id);

            if (sessionIds.length === 0) {
                return res.status(200).json({
                    success: true,
                    count: 0,
                    disputes: []
                });
            }

            const records = await AttendanceRecord.find({
                sessionId: { $in: sessionIds }
            }).select("_id");

            const recordIds = records.map(item => item._id);

            filter.attendanceRecordId = {
                $in: recordIds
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
        console.error("Get disputes error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load attendance disputes."
        });
    }
};


// TEACHER / ADMIN: REVIEW DISPUTE
const reviewDispute = async (req, res) => {
    try {
        const { disputeId } = req.params;
        const { decision, reviewerNote } = req.body;

        if (!mongoose.isValidObjectId(disputeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid dispute ID."
            });
        }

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

        // Teacher can review only their own session disputes.
        if (
            req.user.role === "teacher" &&
            String(session.teacherId) !== String(req.user._id)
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

        // Send notification to the student.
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
        console.error("Review dispute error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to review attendance dispute."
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
        console.error("Get audit history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load audit history."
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