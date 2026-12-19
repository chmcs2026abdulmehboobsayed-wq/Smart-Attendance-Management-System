const mongoose = require("mongoose");

const attendanceRecordSchema = new mongoose.Schema(
    {
        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "AttendanceSession",
            required: true
        },

        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        status: {
            type: String,
            enum: [
                "present",
                "partial",
                "absent",
                "pending_review"
            ],
            default: "present"
        },

        markedAt: {
            type: Date,
            default: null
        },

        checkIns: [
            {
                slot: {
                    type: Number,
                    required: true
                },

                checkedInAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],

        totalExpectedCheckIns: {
            type: Number,
            default: 0
        },

        totalCompletedCheckIns: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

attendanceRecordSchema.index(
    { sessionId: 1, studentId: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "AttendanceRecord",
    attendanceRecordSchema
);