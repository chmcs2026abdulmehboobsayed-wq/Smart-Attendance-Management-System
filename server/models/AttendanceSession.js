const mongoose = require("mongoose");

const attendanceSessionSchema = new mongoose.Schema(
    {
        subjectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject",
            required: true,
        },

        classId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Class",
            required: true,
        },

        teacherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        lectureTitle: {
            type: String,
            trim: true,
            maxlength: 120,
            default: "Class Lecture",
        },

        topic: {
            type: String,
            trim: true,
            maxlength: 300,
            default: "",
        },

        startTime: {
            type: Date,
            default: Date.now,
        },

        endTime: {
            type: Date,
            default: null,
        },

        status: {
            type: String,
            enum: ["active", "ended"],
            default: "active",
        },

        checkInIntervalMinutes: {
            type: Number,
            default: 15,
            min: 5,
            max: 60,
        },

        lateAfterMinutes: {
            type: Number,
            default: 10,
            min: 0,
            max: 60,
        },
    },
    { timestamps: true }
);

attendanceSessionSchema.index({
    subjectId: 1,
    classId: 1,
    status: 1,
});

attendanceSessionSchema.index({
    teacherId: 1,
    startTime: -1,
});

module.exports = mongoose.model(
    "AttendanceSession",
    attendanceSessionSchema
);