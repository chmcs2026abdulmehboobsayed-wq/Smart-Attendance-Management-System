const TeacherAssignment = require("../models/TeacherAssignment");
const Subject = require("../models/Subject");
const AttendanceSession = require("../models/AttendanceSession");
const AttendanceRecord = require("../models/AttendanceRecord");
const Enrollment = require("../models/Enrollment");

const getTeacherAnalytics = async (req, res) => {
  try {
    const teacherId = req.user._id;

    const assignments = await TeacherAssignment.find({
      teacherId,
      isActive: true,
    }).select("subjectId");

    const assignedSubjectIds = assignments.map(
      (item) => item.subjectId
    );

    // Include legacy subjects assigned directly to the teacher.
    const subjects = await Subject.find({
      isActive: true,
      $or: [
        { _id: { $in: assignedSubjectIds } },
        { teacherId },
      ],
    }).populate("classId", "name section academicYear");

    const subjectIds = subjects.map((subject) => subject._id);

    if (!subjectIds.length) {
      return res.status(200).json({
        success: true,
        analytics: {
          overview: {
            totalSubjects: 0,
            totalClasses: 0,
            totalStudents: 0,
            totalSessions: 0,
            attendanceRate: 0,
            present: 0,
            late: 0,
            partial: 0,
            absent: 0,
            pendingReview: 0,
          },
          subjectPerformance: [],
          monthlyTrend: [],
          recentSessions: [],
        },
      });
    }

    const sessions = await AttendanceSession.find({
      teacherId,
      subjectId: { $in: subjectIds },
      status: "ended",
    })
      .populate("subjectId", "name code")
      .populate("classId", "name section academicYear")
      .sort({ startTime: -1 });

    const classIds = [
      ...new Set(
        subjects
          .map((subject) => subject.classId?._id?.toString())
          .filter(Boolean)
      ),
    ];

    const enrollments = await Enrollment.find({
      classId: { $in: classIds },
      status: "active",
    }).select("studentId classId");

    const enrollmentCountByClass = new Map();

    enrollments.forEach((enrollment) => {
      const classId = enrollment.classId.toString();

      enrollmentCountByClass.set(
        classId,
        (enrollmentCountByClass.get(classId) || 0) + 1
      );
    });

    const sessionIds = sessions.map((session) => session._id);

    const records = sessionIds.length
      ? await AttendanceRecord.find({
          sessionId: { $in: sessionIds },
        }).select("sessionId status")
      : [];

    const recordsBySession = new Map();

    records.forEach((record) => {
      const sessionId = record.sessionId.toString();

      if (!recordsBySession.has(sessionId)) {
        recordsBySession.set(sessionId, []);
      }

      recordsBySession.get(sessionId).push(record);
    });

    const totals = {
      totalSessions: sessions.length,
      totalStudents: enrollments.length,
      expected: 0,
      present: 0,
      late: 0,
      partial: 0,
      absent: 0,
      pendingReview: 0,
    };

    const subjectMap = new Map();
    const monthlyMap = new Map();
    const recentSessions = [];

    sessions.forEach((session) => {
      const classId = session.classId?._id?.toString();
      const subjectId = session.subjectId?._id?.toString();

      const enrolledCount =
        enrollmentCountByClass.get(classId) || 0;

      const sessionRecords =
        recordsBySession.get(session._id.toString()) || [];

      const counts = {
        present: 0,
        late: 0,
        partial: 0,
        absent: 0,
        pendingReview: 0,
      };

      sessionRecords.forEach((record) => {
        if (record.status === "present") counts.present++;
        else if (record.status === "late") counts.late++;
        else if (record.status === "partial") counts.partial++;
        else if (record.status === "absent") counts.absent++;
        else if (record.status === "pending_review") {
          counts.pendingReview++;
        }
      });

      const expected = enrolledCount;
      const attended =
        counts.present + counts.late + counts.partial;

      // Missing attendance records are treated as absent for reporting.
      const absent = Math.max(
        0,
        expected - attended - counts.pendingReview
      );

      const rate = expected
        ? Number(((attended / expected) * 100).toFixed(2))
        : 0;

      totals.expected += expected;
      totals.present += counts.present;
      totals.late += counts.late;
      totals.partial += counts.partial;
      totals.absent += absent;
      totals.pendingReview += counts.pendingReview;

      if (!subjectMap.has(subjectId)) {
        subjectMap.set(subjectId, {
          subjectId,
          subjectName: session.subjectId?.name || "Unknown",
          subjectCode: session.subjectId?.code || "",
          className: session.classId
            ? `${session.classId.name} ${session.classId.section}`
            : "Unknown",
          sessions: 0,
          expected: 0,
          present: 0,
          late: 0,
          partial: 0,
          absent: 0,
          pendingReview: 0,
        });
      }

      const subjectStats = subjectMap.get(subjectId);

      subjectStats.sessions++;
      subjectStats.expected += expected;
      subjectStats.present += counts.present;
      subjectStats.late += counts.late;
      subjectStats.partial += counts.partial;
      subjectStats.absent += absent;
      subjectStats.pendingReview += counts.pendingReview;

      const date = new Date(session.startTime);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          month: monthKey,
          sessions: 0,
          expected: 0,
          attended: 0,
        });
      }

      const monthStats = monthlyMap.get(monthKey);

      monthStats.sessions++;
      monthStats.expected += expected;
      monthStats.attended += attended;

      recentSessions.push({
        _id: session._id,
        subject: session.subjectId?.name || "Unknown",
        className: session.classId
          ? `${session.classId.name} ${session.classId.section}`
          : "Unknown",
        startTime: session.startTime,
        expected,
        present: counts.present,
        late: counts.late,
        partial: counts.partial,
        absent,
        pendingReview: counts.pendingReview,
        attendanceRate: rate,
      });
    });

    const subjectPerformance = Array.from(
      subjectMap.values()
    ).map((item) => {
      const attended =
        item.present + item.late + item.partial;

      return {
        ...item,
        attendanceRate: item.expected
          ? Number(
              ((attended / item.expected) * 100).toFixed(2)
            )
          : 0,
      };
    });

    const monthlyTrend = Array.from(
      monthlyMap.values()
    )
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6)
      .map((item) => ({
        ...item,
        attendanceRate: item.expected
          ? Number(
              ((item.attended / item.expected) * 100).toFixed(2)
            )
          : 0,
      }));

    const totalAttended =
      totals.present + totals.late + totals.partial;

    const attendanceRate = totals.expected
      ? Number(
          ((totalAttended / totals.expected) * 100).toFixed(2)
        )
      : 0;

    const uniqueClasses = new Set(
      subjects
        .map((subject) => subject.classId?._id?.toString())
        .filter(Boolean)
    );

    return res.status(200).json({
      success: true,
      analytics: {
        overview: {
          totalSubjects: subjects.length,
          totalClasses: uniqueClasses.size,
          totalStudents: enrollments.length,
          totalSessions: totals.totalSessions,
          attendanceRate,
          present: totals.present,
          late: totals.late,
          partial: totals.partial,
          absent: totals.absent,
          pendingReview: totals.pendingReview,
        },
        subjectPerformance,
        monthlyTrend,
        recentSessions: recentSessions.slice(0, 10),
      },
    });
  } catch (error) {
    console.error("Teacher analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load teacher analytics.",
    });
  }
};

module.exports = {
  getTeacherAnalytics,
};