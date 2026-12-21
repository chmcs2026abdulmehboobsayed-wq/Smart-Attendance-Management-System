const mongoose = require("mongoose");

const attendanceDisputeSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        attendanceRecordId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AttendanceRecord",
            required: true
        },

        requestedStatus: {
            type: String,
            enum: ["present", "partial", "absent"],
            required: true
        },

        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        reviewerNote: {
            type: String,
            default: "",
            maxlength: 500
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model(
    "AttendanceDispute",
    attendanceDisputeSchema
);