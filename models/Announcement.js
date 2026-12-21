const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000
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

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        priority: {
            type: String,
            enum: ["normal", "important", "urgent"],
            default: "normal"
        },

        isPinned: {
            type: Boolean,
            default: false
        },

        isActive: {
            type: Boolean,
            default: true
        },

        expiresAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

announcementSchema.index({
    classId: 1,
    isPinned: -1,
    createdAt: -1
});

announcementSchema.index({
    expiresAt: 1
});

module.exports = mongoose.model(
    "Announcement",
    announcementSchema
);