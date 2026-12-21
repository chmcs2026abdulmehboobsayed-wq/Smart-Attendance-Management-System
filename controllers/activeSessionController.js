const AttendanceSession = require("../models/AttendanceSession");
const startSession = require("./attendanceController").startSession;

// Recover teacher's active session
const getActiveSession = async (req, res) => {
  try {
    const session = await AttendanceSession.findOne({
      teacherId: req.user._id,
      status: "active",
    })
      .sort({ startTime: -1 })
      .populate("subjectId", "name code")
      .populate("classId", "name section");

    return res.status(200).json({
      success: true,
      session,
    });
  } catch (error) {
    console.error("Active session recovery error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to recover active attendance session.",
    });
  }
};

// Prevent multiple active sessions for one teacher
const startSessionSafely = async (req, res, next) => {
  try {
    const existingSession = await AttendanceSession.findOne({
      teacherId: req.user._id,
      status: "active",
    })
      .populate("subjectId", "name code")
      .populate("classId", "name section");

    if (existingSession) {
      return res.status(409).json({
        success: false,
        message:
          "You already have an active attendance session. End it before starting another.",
        session: existingSession,
      });
    }

    return startSession(req, res, next);
  } catch (error) {
    console.error("Safe session start error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to start attendance session.",
    });
  }
};

module.exports = {
  getActiveSession,
  startSessionSafely,
};