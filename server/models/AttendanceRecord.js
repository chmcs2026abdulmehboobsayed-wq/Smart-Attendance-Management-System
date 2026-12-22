const mongoose = require("mongoose");

const AttendanceSession = require("./AttendanceSession");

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
                "late",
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
            default: 0,
            min: 0
        },

        totalCompletedCheckIns: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    { timestamps: true }
);

// Automatically detect late attendance for new records.
attendanceRecordSchema.pre("save", async function () {
    if (!this.isNew || !this.markedAt) {
        return;
    }

    const session = await AttendanceSession.findById(
        this.sessionId
    ).select("startTime lateAfterMinutes");

    if (!session) {
        throw new Error("Attendance session not found.");
    }

    const allowedMinutes =
        session.lateAfterMinutes ?? 10;

    const lateDeadline =
        new Date(session.startTime).getTime() +
        allowedMinutes * 60 * 1000;

    const attendanceTime =
        new Date(this.markedAt).getTime();

    if (
        attendanceTime > lateDeadline &&
        this.status === "present"
    ) {
        this.status = "late";
    }
});

// One attendance record per student per session.
attendanceRecordSchema.index(
    { sessionId: 1, studentId: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "AttendanceRecord",
    attendanceRecordSchema
);