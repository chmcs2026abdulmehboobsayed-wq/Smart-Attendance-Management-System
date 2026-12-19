const mongoose = require("mongoose");

const verificationEventSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AttendanceSession",
            required: true
        },

        attendanceRecordId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AttendanceRecord",
            default: null
        },

        eventType: {
            type: String,
            enum: [
                "attendance_marked",
                "check_in",
                "verification_failed"
            ],
            required: true
        },

        status: {
            type: String,
            enum: ["success", "failed"],
            required: true
        },

        message: {
            type: String,
            default: ""
        },

        verifiedAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

verificationEventSchema.index({
    studentId: 1,
    sessionId: 1,
    verifiedAt: -1
});

module.exports = mongoose.model(
    "VerificationEvent",
    verificationEventSchema
);