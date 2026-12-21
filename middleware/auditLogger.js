const AuditLog = require("../models/AuditLog");

const auditLogger = (req, res, next) => {
  const methods = ["POST", "PUT", "PATCH", "DELETE"];

  if (!methods.includes(req.method)) {
    return next();
  }

  res.on("finish", async () => {
    try {
      if (res.statusCode >= 400 || !req.user?._id) {
        return;
      }

      const routePath = req.baseUrl + req.path;

      const action = `${req.method}_${routePath}`
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
        .toUpperCase();

      const targetType =
        routePath.split("/").filter(Boolean).slice(-1)[0] ||
        "System";

      const targetId =
        req.params.id ||
        req.params.studentId ||
        req.params.teacherId ||
        req.params.classId ||
        req.params.subjectId ||
        req.params.disputeId ||
        null;

      const changedFields = Object.keys(req.body || {}).filter(
        (field) =>
          ![
            "password",
            "confirmPassword",
            "token",
            "resetToken",
            "authorization",
          ].includes(field.toLowerCase())
      );

      await AuditLog.create({
        performedBy: req.user._id,
        action,
        targetType,
        targetId,
        details: JSON.stringify({
          method: req.method,
          path: routePath,
          statusCode: res.statusCode,
          changedFields,
          ipAddress: req.ip,
        }),
      });
    } catch (error) {
      console.error("Audit logging failed:", error.message);
    }
  });

  next();
};

module.exports = auditLogger;