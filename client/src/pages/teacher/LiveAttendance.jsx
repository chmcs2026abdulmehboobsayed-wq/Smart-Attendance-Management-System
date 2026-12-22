import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ClipboardCheck,
  Play,
  Square,
  RefreshCw,
  Users,
  Clock,
  CheckCircle2,
  QrCode,
  Timer,
  History,
  BookOpen,
  AlertCircle,
  TrendingUp
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import API from "../../services/api";
import { connectSocket } from "../../services/socket";
import SessionTimer from "../../components/common/SessionTimer";

export default function LiveAttendance() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [session, setSession] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [liveSummary, setLiveSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);

  const [intervalMinutes, setIntervalMinutes] = useState(15);
  const [lectureTitle, setLectureTitle] = useState("");
  const [topic, setTopic] = useState("");

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPages, setHistoryPages] = useState(1);

  const [finalSummary, setFinalSummary] = useState(null);

  const [qrToken, setQrToken] = useState("");
  const [qrLoading, setQrLoading] = useState(false);
  const [qrExpiresAt, setQrExpiresAt] = useState(null);
  const [qrCountdown, setQrCountdown] = useState(0);

  const getId = item => item?._id || item?.id;

  // LOAD TEACHER CLASSES AND SUBJECTS
  const loadOptions = useCallback(async () => {
    try {
      const [classRes, subjectRes] = await Promise.all([
        API.get("/teacher/classes"),
        API.get("/teacher/subjects")
      ]);

      const classData =
        classRes.data?.classes ||
        classRes.data?.data?.classes ||
        classRes.data?.data ||
        [];

      const subjectData =
        subjectRes.data?.subjects ||
        subjectRes.data?.data?.subjects ||
        subjectRes.data?.data ||
        [];

      setClasses(Array.isArray(classData) ? classData : []);
      setSubjects(Array.isArray(subjectData) ? subjectData : []);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to load classes and subjects"
      );
    }
  }, []);

  // LOAD LIVE ATTENDANCE
  const loadLiveAttendance = useCallback(async sessionId => {
    if (!sessionId) return;

    try {
      const response = await API.get(
        `/attendance/live/${sessionId}`
      );

      const data = response.data?.data || response.data;

      setAttendance(
        Array.isArray(data?.attendance)
          ? data.attendance
          : []
      );

      setLiveSummary(data?.summary || null);

      if (data?.session) {
        setSession(data.session);
      }

    } catch (error) {
      console.error("Live attendance refresh failed:", error);
    }
  }, []);

  // RECOVER ACTIVE SESSION
  const recoverActiveSession = useCallback(async () => {
    try {
      const response = await API.get("/attendance/active");

      const activeSession = response.data?.session;

      if (activeSession?._id) {
        setSession(activeSession);
        await loadLiveAttendance(activeSession._id);
      } else {
        setSession(null);
        setAttendance([]);
        setLiveSummary(null);
      }

    } catch (error) {
      console.error("Active session recovery failed:", error);
    }
  }, [loadLiveAttendance]);

  // LOAD SESSION HISTORY
  const loadHistory = useCallback(async (page = 1) => {
    try {
      setHistoryLoading(true);

      const response = await API.get(
        `/attendance/history?page=${page}&limit=10`
      );

      const data = response.data?.data || response.data;

      const sessions =
        data?.sessions ||
        data?.history ||
        data?.results ||
        [];

      setHistory(Array.isArray(sessions) ? sessions : []);

      const pagination = data?.pagination || {};

      setHistoryPage(
        Number(pagination.currentPage || pagination.page || page)
      );

      setHistoryPages(
        Math.max(
          1,
          Number(
            pagination.totalPages ||
            pagination.pages ||
            data?.totalPages ||
            1
          )
        )
      );

    } catch (error) {
      console.error("Session history error:", error);

      toast.error(
        error.response?.data?.message ||
        "Unable to load lecture history"
      );

    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // INITIALIZE PAGE
  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      await loadOptions();

      if (!mounted) return;

      await recoverActiveSession();

      if (!mounted) return;

      await loadHistory(1);

      if (mounted) {
        setLoading(false);
      }
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, [loadOptions, recoverActiveSession, loadHistory]);

  // SOCKET REAL-TIME UPDATES
  useEffect(() => {
    if (!session?._id) return;

    const socket = connectSocket();

    const refreshAttendance = () => {
      loadLiveAttendance(session._id);
    };

    const handleSessionEnded = data => {
      if (
        data?.sessionId &&
        String(data.sessionId) === String(session._id)
      ) {
        setSession(null);
        setAttendance([]);
        setLiveSummary(null);
        setQrToken("");
        setQrExpiresAt(null);

        loadHistory(1);

        toast("Attendance session has ended");
      }
    };

    socket.on("attendance_marked", refreshAttendance);
    socket.on("attendance_bulk_marked", refreshAttendance);
    socket.on("session_ended", handleSessionEnded);

    const backupTimer = setInterval(
      refreshAttendance,
      10000
    );

    return () => {
      socket.off("attendance_marked", refreshAttendance);
      socket.off("attendance_bulk_marked", refreshAttendance);
      socket.off("session_ended", handleSessionEnded);

      clearInterval(backupTimer);
    };
  }, [session?._id, loadLiveAttendance, loadHistory]);

  // GENERATE QR CODE
  const generateQR = useCallback(async () => {
    if (!session?._id) return;

    try {
      setQrLoading(true);

      const response = await API.post(
        `/attendance/qr/${session._id}`
      );

      const data = response.data?.data || response.data;
      const token = data?.token;

      if (!token) {
        throw new Error("QR token was not returned by server");
      }

      setQrToken(token);

      const expiry = data?.expiresAt
        ? new Date(data.expiresAt)
        : new Date(Date.now() + 25000);

      setQrExpiresAt(expiry);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to generate QR code"
      );

    } finally {
      setQrLoading(false);
    }
  }, [session?._id]);

  // AUTOMATIC QR REFRESH
  useEffect(() => {
    if (!session?._id) {
      setQrToken("");
      setQrExpiresAt(null);
      return;
    }

    let mounted = true;
    let generating = false;

    const refreshQR = async () => {
      if (!mounted || generating) return;

      generating = true;

      try {
        await generateQR();
      } finally {
        generating = false;
      }
    };

    refreshQR();

    const qrInterval = setInterval(
      refreshQR,
      20000
    );

    return () => {
      mounted = false;
      clearInterval(qrInterval);
    };
  }, [session?._id, generateQR]);

  // QR COUNTDOWN
  useEffect(() => {
    if (!qrExpiresAt) {
      setQrCountdown(0);
      return;
    }

    const updateCountdown = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (new Date(qrExpiresAt).getTime() - Date.now()) / 1000
        )
      );

      setQrCountdown(remaining);
    };

    updateCountdown();

    const timer = setInterval(updateCountdown, 1000);

    return () => clearInterval(timer);
  }, [qrExpiresAt]);

  // START ATTENDANCE SESSION
  const startSession = async event => {
    event.preventDefault();

    const subjectId = document.getElementById(
      "live-attendance-subject"
    )?.value;

    if (!subjectId) {
      toast.error("Please select a subject");
      return;
    }

    if (!lectureTitle.trim()) {
      toast.error("Please enter lecture title");
      return;
    }

    try {
      setStarting(true);
      setFinalSummary(null);

      const response = await API.post("/attendance/start", {
        subjectId,
        lectureTitle: lectureTitle.trim(),
        topic: topic.trim(),
        checkInIntervalMinutes: Number(intervalMinutes)
      });

      const data = response.data?.data || response.data;
      const newSession = data?.session;

      if (!newSession?._id) {
        toast.error("Server did not return a valid session");
        return;
      }

      setSession(newSession);
      setAttendance([]);
      setLiveSummary(null);

      setLectureTitle("");
      setTopic("");

      toast.success("Lecture attendance started");

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to start attendance session"
      );

    } finally {
      setStarting(false);
    }
  };

  // END ATTENDANCE SESSION
  const endSession = async () => {
    if (!session?._id || ending) return;

    const confirmed = window.confirm(
      "Are you sure you want to end this lecture and finalize attendance?"
    );

    if (!confirmed) return;

    try {
      setEnding(true);

      const response = await API.patch(
        `/attendance/end/${session._id}`
      );

      const result = response.data?.data || response.data;

      setFinalSummary(
        result?.summary ||
        result?.attendanceSummary ||
        null
      );

      setSession(null);
      setAttendance([]);
      setLiveSummary(null);

      setQrToken("");
      setQrExpiresAt(null);

      await loadHistory(1);

      toast.success("Lecture ended and attendance finalized");

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to end session"
      );

    } finally {
      setEnding(false);
    }
  };

  // ATTENDANCE COUNTS
  const presentCount = attendance.filter(
    item => item.status === "present"
  ).length;

  const lateCount = attendance.filter(
    item => item.status === "late"
  ).length;

  const partialCount = attendance.filter(
    item => item.status === "partial"
  ).length;

  const absentCount = attendance.filter(
    item => item.status === "absent"
  ).length;

  const pendingReviewCount = attendance.filter(
    item => item.status === "pending_review"
  ).length;

  const totalStudents =
    liveSummary?.totalStudents ?? attendance.length;

  const markedCount =
    liveSummary?.marked ?? attendance.length;

  const notMarkedCount =
    liveSummary?.notMarked ??
    Math.max(0, totalStudents - markedCount);

  const formatDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return "—";

    const duration = Math.max(
      0,
      Math.round(
        (new Date(endTime) - new Date(startTime)) / 60000
      )
    );

    return `${duration} min`;
  };

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="loading-state">
        Loading attendance workspace...
      </div>
    );
  }

  return (
    <div className="page-container">

      {/* PAGE HEADER */}

      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            CLASSROOM CONTROL
          </span>

          <h1>Live Attendance</h1>

          <p>
            Manage lectures and classroom attendance in real time.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={() => {
            if (session) {
              loadLiveAttendance(session._id);
            } else {
              recoverActiveSession();
            }

            loadHistory(historyPage);
          }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* FINAL SESSION SUMMARY */}

      {!session && finalSummary && (
        <div className="content-card">
          <div className="card-toolbar">
            <div>
              <h2>
                <CheckCircle2
                  size={19}
                  style={{
                    display: "inline",
                    marginRight: 8,
                    verticalAlign: "middle"
                  }}
                />
                Last Lecture Summary
              </h2>

              <p>
                Attendance was finalized successfully.
              </p>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <h3>{finalSummary.totalStudents ?? 0}</h3>
              <p>Total Students</p>
            </div>

            <div className="stat-card">
              <h3>{finalSummary.present ?? 0}</h3>
              <p>Present</p>
            </div>

            <div className="stat-card">
              <h3>{finalSummary.late ?? 0}</h3>
              <p>Late</p>
            </div>

            <div className="stat-card">
              <h3>{finalSummary.partial ?? 0}</h3>
              <p>Partial</p>
            </div>

            <div className="stat-card">
              <h3>{finalSummary.absent ?? 0}</h3>
              <p>Absent</p>
            </div>
          </div>
        </div>
      )}

      {/* NO ACTIVE SESSION */}

      {!session ? (
        <div className="content-card">

          <div className="card-toolbar">
            <div>
              <h2>Start New Lecture</h2>

              <p>
                Enter lecture details and configure attendance.
              </p>
            </div>

            <div className="entity-icon">
              <ClipboardCheck size={24} />
            </div>
          </div>

          <form onSubmit={startSession}>
            <div className="form-grid">

              <div className="form-group">
                <label htmlFor="live-attendance-subject">
                  Select Subject
                </label>

                <select
                  id="live-attendance-subject"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    Choose subject
                  </option>

                  {subjects.map(subject => (
                    <option
                      key={getId(subject)}
                      value={getId(subject)}
                    >
                      {subject.name} ({subject.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="lecture-title">
                  Lecture Title
                </label>

                <input
                  id="lecture-title"
                  type="text"
                  value={lectureTitle}
                  onChange={event =>
                    setLectureTitle(event.target.value)
                  }
                  placeholder="Example: Introduction to DBMS"
                  maxLength={120}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="lecture-topic">
                  Lecture Topic
                </label>

                <input
                  id="lecture-topic"
                  type="text"
                  value={topic}
                  onChange={event =>
                    setTopic(event.target.value)
                  }
                  placeholder="Example: Database normalization"
                  maxLength={300}
                />
              </div>

              <div className="form-group">
                <label htmlFor="check-in-interval">
                  Check-in Interval
                </label>

                <select
                  id="check-in-interval"
                  value={intervalMinutes}
                  onChange={event =>
                    setIntervalMinutes(Number(event.target.value))
                  }
                >
                  {[5, 10, 15, 20, 30, 45, 60].map(minute => (
                    <option key={minute} value={minute}>
                      Every {minute} minutes
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <div className="modal-actions">
              <button
                className="btn-primary"
                type="submit"
                disabled={starting}
              >
                <Play size={16} />

                {starting ? "Starting..." : "Start Lecture"}
              </button>
            </div>
          </form>
        </div>
      ) : (

        /* ACTIVE SESSION */

        <>
          <div className="dashboard-welcome">
            <div>
              <span className="page-eyebrow">
                SESSION IN PROGRESS
              </span>

              <h2>
                {session.lectureTitle ||
                  session.subjectId?.name ||
                  "Live Attendance Session"}
              </h2>

              <p>
                {session.subjectId?.name || "Subject"}
                {" • "}
                {session.subjectId?.code || ""}
              </p>

              {session.topic && (
                <p>
                  <strong>Topic:</strong> {session.topic}
                </p>
              )}

              <p>
                {session.classId?.name || "Class"}{" "}
                {session.classId?.section || ""}
              </p>

              <span className="status-badge active">
                LIVE
              </span>
            </div>

            <div className="welcome-icon">
              <ClipboardCheck size={42} />
            </div>
          </div>

          {/* SESSION TIMER */}

          <div className="content-card">
            <div className="card-toolbar">
              <div>
                <h2>
                  <Timer
                    size={19}
                    style={{
                      display: "inline",
                      marginRight: 8,
                      verticalAlign: "middle"
                    }}
                  />
                  Lecture Timer
                </h2>

                <p>
                  Live duration of the current lecture.
                </p>
              </div>
            </div>

            <SessionTimer
              startTime={session.startTime}
              status={session.status}
            />
          </div>

          {/* QR ATTENDANCE */}

          <div className="content-card">
            <div className="card-toolbar">
              <div>
                <h2>
                  <QrCode
                    size={19}
                    style={{
                      display: "inline",
                      marginRight: 8,
                      verticalAlign: "middle"
                    }}
                  />
                  Smart QR Attendance
                </h2>

                <p>
                  Students can scan this QR code to mark attendance.
                </p>
              </div>

              <button
                className="btn-secondary"
                onClick={generateQR}
                disabled={qrLoading}
              >
                <RefreshCw size={15} />

                {qrLoading ? "Generating..." : "Refresh QR"}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
                padding: "20px 10px"
              }}
            >
              {qrToken ? (
                <>
                  <div
                    style={{
                      background: "#ffffff",
                      padding: 18,
                      borderRadius: 14,
                      border: "1px solid #e2e8f0"
                    }}
                  >
                    <QRCodeSVG
                      value={qrToken}
                      size={220}
                      level="H"
                      includeMargin
                    />
                  </div>

                  <strong>
                    QR expires in {qrCountdown} seconds
                  </strong>

                  <p
                    style={{
                      color: "#64748b",
                      textAlign: "center",
                      fontSize: 13
                    }}
                  >
                    QR code refreshes automatically.
                    Students should scan the latest QR.
                  </p>
                </>
              ) : (
                <div className="empty-state">
                  <QrCode size={36} />

                  <p>
                    {qrLoading
                      ? "Generating QR code..."
                      : "QR code is not available."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ATTENDANCE STATISTICS */}

          <div className="stats-grid">

            <div className="stat-card">
              <div className="stat-icon">
                <Users />
              </div>
              <h3>{totalStudents}</h3>
              <p>Total Students</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <CheckCircle2 />
              </div>
              <h3>{presentCount}</h3>
              <p>Present</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <Clock />
              </div>
              <h3>{lateCount}</h3>
              <p>Late</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <TrendingUp />
              </div>
              <h3>{partialCount}</h3>
              <p>Partial</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <AlertCircle />
              </div>
              <h3>{absentCount}</h3>
              <p>Absent</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <Clock />
              </div>
              <h3>{pendingReviewCount}</h3>
              <p>Pending Review</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <Users />
              </div>
              <h3>{notMarkedCount}</h3>
              <p>Not Marked Yet</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <CheckCircle2 />
              </div>
              <h3>{markedCount}</h3>
              <p>Marked Records</p>
            </div>

          </div>

          {/* LIVE ATTENDANCE TABLE */}

          <div className="content-card">
            <div className="card-toolbar">
              <div>
                <h2>Live Attendance Records</h2>

                <p>
                  Updates automatically when students mark attendance.
                </p>
              </div>

              <button
                className="btn-danger"
                onClick={endSession}
                disabled={ending}
              >
                <Square size={15} />

                {ending ? "Ending..." : "End Lecture"}
              </button>
            </div>

            {attendance.length === 0 ? (
              <div className="empty-state">
                <Users size={36} />

                <h3>Waiting for attendance</h3>

                <p>
                  Student records will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Student ID</th>
                      <th>Status</th>
                      <th>Check-ins</th>
                      <th>Marked At</th>
                    </tr>
                  </thead>

                  <tbody>
                    {attendance.map(item => {
                      const student = item.studentId || {};

                      return (
                        <tr key={item._id}>
                          <td>
                            {student.name || "Student"}
                          </td>

                          <td>
                            {student.studentId || "—"}
                          </td>

                          <td>
                            <span
                              className={`status-badge ${
                                item.status === "present"
                                  ? "active"
                                  : item.status === "absent"
                                    ? "rejected"
                                    : "pending"
                              }`}
                            >
                              {item.status?.replace("_", " ") || "Unknown"}
                            </span>
                          </td>

                          <td>
                            {item.totalCompletedCheckIns || 0}
                            {" / "}
                            {item.totalExpectedCheckIns || 0}
                          </td>

                          <td>
                            {item.markedAt
                              ? new Date(item.markedAt).toLocaleTimeString()
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* LECTURE HISTORY */}

      {!session && (
        <div className="content-card">
          <div className="card-toolbar">
            <div>
              <h2>
                <History
                  size={19}
                  style={{
                    display: "inline",
                    marginRight: 8,
                    verticalAlign: "middle"
                  }}
                />
                Previous Lectures
              </h2>

              <p>
                Review your previously completed attendance sessions.
              </p>
            </div>

            <button
              className="btn-secondary"
              onClick={() => loadHistory(1)}
              disabled={historyLoading}
            >
              <RefreshCw size={15} />
              Refresh History
            </button>
          </div>

          {historyLoading ? (
            <div className="loading-state">
              Loading lecture history...
            </div>
          ) : history.length === 0 ? (
            <div className="empty-state">
              <BookOpen size={36} />

              <h3>No lecture history</h3>

              <p>
                Completed lectures will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Lecture</th>
                      <th>Subject</th>
                      <th>Class</th>
                      <th>Date</th>
                      <th>Duration</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map(item => (
                      <tr key={item._id}>
                        <td>
                          <strong>
                            {item.lectureTitle ||
                              item.subjectId?.name ||
                              "Lecture"}
                          </strong>

                          {item.topic && (
                            <div
                              style={{
                                fontSize: 12,
                                color: "#64748b",
                                marginTop: 4
                              }}
                            >
                              {item.topic}
                            </div>
                          )}
                        </td>

                        <td>
                          {item.subjectId?.name || "—"}
                        </td>

                        <td>
                          {item.classId?.name || "—"}
                          {" "}
                          {item.classId?.section || ""}
                        </td>

                        <td>
                          {item.startTime
                            ? new Date(item.startTime).toLocaleDateString()
                            : "—"}
                        </td>

                        <td>
                          {formatDuration(item.startTime, item.endTime)}
                        </td>

                        <td>
                          <span className="status-badge pending">
                            {item.status || "ended"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 16,
                  padding: 18
                }}
              >
                <button
                  className="btn-secondary"
                  disabled={historyPage <= 1 || historyLoading}
                  onClick={() => loadHistory(historyPage - 1)}
                >
                  Previous
                </button>

                <span>
                  Page {historyPage} of {historyPages}
                </span>

                <button
                  className="btn-secondary"
                  disabled={
                    historyPage >= historyPages ||
                    historyLoading
                  }
                  onClick={() => loadHistory(historyPage + 1)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      )}

    </div>
  );
}