const mongoose = require("mongoose");

const classroomResourceSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        classId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Class",
            required: true
        },

        subjectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject",
            required: true
        },

        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        fileUrl: {
            type: String,
            required: true
        },

        publicId: {
            type: String,
            required: true
        },

        fileName: {
            type: String,
            required: true
        },

        fileType: {
            type: String,
            required: true
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

classroomResourceSchema.index({
    classId: 1,
    subjectId: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "ClassroomResource",
    classroomResourceSchema
);