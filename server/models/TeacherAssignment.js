const mongoose = require("mongoose");

const teacherAssignmentSchema = new mongoose.Schema(
    {
        teacherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        subjectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject",
            required: true
        },

        classId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Class",
            required: true
        },

        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        isActive: {
            type: Boolean,
            default: true
        },

        assignedAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

teacherAssignmentSchema.index(
    { teacherId: 1, subjectId: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "TeacherAssignment",
    teacherAssignmentSchema
);