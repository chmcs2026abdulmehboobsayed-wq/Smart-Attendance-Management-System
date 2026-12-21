const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Enrollment = require("../models/Enrollment");

const getStudentActiveSessions = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({
            studentId: req.user._id,
            status: "active"
        }).select("classId");

        const classIds = enrollments.map(item => item.classId);

        if (!classIds.length) {
            return res.status(200).json({
                success: true,
                count: 0,
                sessions: []
            });
        }

        const sessions = await AttendanceSession.find({
            classId: { $in: classIds },
            status: "active"
        })
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .populate("teacherId", "name")
            .sort({ startTime: -1 });

        const sessionIds = sessions.map(session => session._id);

        const records = await AttendanceRecord.find({
            studentId: req.user._id,
            sessionId: { $in: sessionIds }
        });

        const recordMap = new Map(
            records.map(record => [
                record.sessionId.toString(),
                record
            ])
        );

        const result = sessions.map(session => ({
            ...session.toObject(),
            attendanceRecord:
                recordMap.get(session._id.toString()) || null
        }));

        return res.status(200).json({
            success: true,
            count: result.length,
            sessions: result
        });

    } catch (error) {
        console.error("Student active sessions error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load active attendance sessions."
        });
    }
};

module.exports = {
    getStudentActiveSessions
};