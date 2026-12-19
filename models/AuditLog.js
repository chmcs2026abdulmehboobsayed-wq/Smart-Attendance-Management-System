const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
    {
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        action: {
            type: String,
            required: true,
            trim: true
        },
        targetType: {
            type: String,
            required: true,
            trim: true
        },
        targetId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },
        details: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ performedBy: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);