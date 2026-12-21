const mongoose = require("mongoose");

const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Enrollment = require("../models/Enrollment");
const VerificationEvent = require("../models/VerificationEvent");

const bulkMarkAttendance = async (req, res) => {
    try {
        const { sessionId, studentIds } = req.body;

        if (!mongoose.isValidObjectId(sessionId)) {
            return res.status(400).json({
                success: false,
                message: "Valid session ID is required."
            });
        }

        if (
            !Array.isArray(studentIds) ||
            studentIds.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Select at least one student."
            });
        }

        if (studentIds.length > 100) {
            return res.status(400).json({
                success: false,
                message: "You can select a maximum of 100 students at once."
            });
        }

        const uniqueIds = [...new Set(studentIds.map(String))];

        if (
            uniqueIds.some(id => !mongoose.isValidObjectId(id))
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more student IDs are invalid."
            });
        }

        const session = await AttendanceSession.findOne({
            _id: sessionId,
            teacherId: req.user._id,
            status: "active"
        });

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Your active attendance session was not found."
            });
        }

        const enrollments = await Enrollment.find({
            classId: session.classId,
            studentId: { $in: uniqueIds },
            status: "active"
        }).select("studentId");

        const enrolledIds = enrollments.map(
            item => String(item.studentId)
        );

        const notEnrolled = uniqueIds.filter(
            id => !enrolledIds.includes(id)
        );

        const existingRecords = await AttendanceRecord.find({
            sessionId: session._id,
            studentId: { $in: enrolledIds }
        }).select("studentId");

        const alreadyMarkedIds = existingRecords.map(
            item => String(item.studentId)
        );

        const toMark = enrolledIds.filter(
            id => !alreadyMarkedIds.includes(id)
        );

        const now = new Date();

        const operations = toMark.map(studentId => ({
            updateOne: {
                filter: {
                    sessionId: session._id,
                    studentId
                },
                update: {
                    $setOnInsert: {
                        sessionId: session._id,
                        studentId,
                        status: "present",
                        markedAt: now
                    }
                },
                upsert: true
            }
        }));

        let marked = 0;

        if (operations.length > 0) {
            const result = await AttendanceRecord.bulkWrite(
                operations,
                { ordered: false }
            );

            marked = result.upsertedCount || 0;
        }

        const finalRecords = await AttendanceRecord.find({
            sessionId: session._id,
            studentId: { $in: uniqueIds }
        }).select("studentId");

        const finalMarkedIds = finalRecords.map(
            item => String(item.studentId)
        );

        const skippedAsDuplicate = uniqueIds.filter(
            id =>
                enrolledIds.includes(id) &&
                !toMark.includes(id) &&
                finalMarkedIds.includes(id)
        );

        const successfulIds = finalMarkedIds.filter(
            id => toMark.includes(id)
        );

        // Log each successful bulk attendance action.
        if (successfulIds.length > 0) {
            await VerificationEvent.insertMany(
                successfulIds.map(studentId => ({
                    studentId,
                    sessionId: session._id,
                    eventType: "attendance_marked",
                    status: "success",
                    message: "Attendance marked by teacher using bulk attendance."
                })),
                { ordered: false }
            ).catch(error => {
                console.error(
                    "Bulk attendance logging failed:",
                    error.message
                );
            });
        }

        // Notify the teacher's live attendance screen.
        const io = req.app.get("io");

        if (io && successfulIds.length > 0) {
            io.to(`user_${req.user._id}`).emit(
                "attendance_bulk_marked",
                {
                    sessionId: session._id,
                    studentIds: successfulIds,
                    markedCount: successfulIds.length
                }
            );
        }

        return res.status(200).json({
            success: true,
            message: "Bulk attendance processed.",
            summary: {
                requested: uniqueIds.length,
                marked: successfulIds.length,
                alreadyMarked: skippedAsDuplicate.length,
                notEnrolled: notEnrolled.length
            },
            notEnrolled,
            alreadyMarked: skippedAsDuplicate
        });

    } catch (error) {
        console.error("Bulk attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process bulk attendance."
        });
    }
};

module.exports = {
    bulkMarkAttendance
};