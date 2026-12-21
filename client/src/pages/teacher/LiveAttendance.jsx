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

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);

  const [intervalMinutes, setIntervalMinutes] = useState(15);

  // QR states
  const [qrToken, setQrToken] = useState("");
  const [qrLoading, setQrLoading] = useState(false);
  const [qrExpiresAt, setQrExpiresAt] = useState(null);
  const [qrCountdown, setQrCountdown] = useState(0);

  const getId = (item) => item?._id || item?.id;

  // ==========================================
  // LOAD CLASSES AND SUBJECTS
  // ==========================================

  const loadOptions = useCallback(async () => {
    try {
      const [classRes, subjectRes] = await Promise.all([
        API.get("/teacher/classes"),
        API.get("/teacher/subjects"),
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

  // ==========================================
  // LOAD LIVE ATTENDANCE
  // ==========================================

  const loadLiveAttendance = useCallback(async (sessionId) => {
    if (!sessionId) return;

    try {
      const response = await API.get(
        `/attendance/live/${sessionId}`
      );

      const data = response.data;

      setAttendance(
        Array.isArray(data?.attendance)
          ? data.attendance
          : Array.isArray(data?.data?.attendance)
            ? data.data.attendance
            : []
      );

      if (data?.session) {
        setSession(data.session);
      }
    } catch (error) {
      console.error("Live attendance refresh failed:", error);
    }
  }, []);

  // ==========================================
  // RECOVER ACTIVE SESSION
  // ==========================================

  const recoverActiveSession = useCallback(async () => {
    try {
      const response = await API.get("/attendance/active");
      const activeSession = response.data?.session;

      if (activeSession?._id) {
        setSession(activeSession);
        await loadLiveAttendance(activeSession._id);
      } else {
        setSession(null);
      }
    } catch (error) {
      console.error("Active session recovery failed:", error);
    }
  }, [loadLiveAttendance]);

  // ==========================================
  // INITIALIZE PAGE
  // ==========================================

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      await loadOptions();

      if (mounted) {
        await recoverActiveSession();
      }

      if (mounted) {
        setLoading(false);
      }
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, [loadOptions, recoverActiveSession]);

  // ==========================================
  // SOCKET REAL-TIME UPDATES
  // ==========================================

  useEffect(() => {
    if (!session?._id) return;

    const socket = connectSocket();

    const refreshAttendance = () => {
      loadLiveAttendance(session._id);
    };

    const handleSessionEnded = (data) => {
      if (
        data?.sessionId &&
        String(data.sessionId) === String(session._id)
      ) {
        setSession(null);
        setAttendance([]);
        setQrToken("");
        setQrExpiresAt(null);

        toast("Attendance session has ended");
      }
    };

    socket.on("attendance_marked", refreshAttendance);
    socket.on("session_ended", handleSessionEnded);

    const backupTimer = setInterval(
      refreshAttendance,
      10000
    );

    return () => {
      socket.off("attendance_marked", refreshAttendance);
      socket.off("session_ended", handleSessionEnded);
      clearInterval(backupTimer);
    };
  }, [session?._id, loadLiveAttendance]);

  // ==========================================
  // GENERATE QR CODE
  // ==========================================

  const generateQR = useCallback(async () => {
    if (!session?._id) return;

    try {
      setQrLoading(true);

      const response = await API.post(
        `/attendance/qr/${session._id}`
      );

      const token = response.data?.token;

      if (!token) {
        throw new Error("QR token was not returned by server");
      }

      setQrToken(token);

      const expiry = response.data?.expiresAt
        ? new Date(response.data.expiresAt)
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

  // Generate and rotate QR automatically.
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

    const qrInterval = setInterval(refreshQR, 20000);

    return () => {
      mounted = false;
      clearInterval(qrInterval);
    };
  }, [session?._id, generateQR]);

  // ==========================================
  // QR COUNTDOWN
  // ==========================================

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

  // ==========================================
  // START ATTENDANCE SESSION
  // ==========================================

  const startSession = async (event) => {
    event.preventDefault();

    const subjectId = document.getElementById(
      "live-attendance-subject"
    )?.value;

    if (!subjectId) {
      toast.error("Please select a subject");
      return;
    }

    try {
      setStarting(true);

      const response = await API.post("/attendance/start", {
        subjectId,
        checkInIntervalMinutes: Number(intervalMinutes),
      });

      const newSession = response.data?.session;

      if (!newSession?._id) {
        toast.error("Server did not return a valid session");
        return;
      }

      setSession(newSession);
      setAttendance([]);

      toast.success("Attendance session started");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to start attendance session"
      );
    } finally {
      setStarting(false);
    }
  };

  // ==========================================
  // END ATTENDANCE SESSION
  // ==========================================

  const endSession = async () => {
    if (!session?._id || ending) return;

    const confirmed = window.confirm(
      "Are you sure you want to end this attendance session?"
    );

    if (!confirmed) return;

    try {
      setEnding(true);

      await API.patch(`/attendance/end/${session._id}`);

      setSession(null);
      setAttendance([]);
      setQrToken("");
      setQrExpiresAt(null);

      toast.success("Attendance session ended successfully");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to end session"
      );
    } finally {
      setEnding(false);
    }
  };

  // ==========================================
  // ATTENDANCE STATISTICS
  // ==========================================

  const presentCount = attendance.filter(
    (item) => item.status === "present"
  ).length;

  const partialCount = attendance.filter(
    (item) => item.status === "partial"
  ).length;

  const absentCount = attendance.filter(
    (item) => item.status === "absent"
  ).length;

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="loading-state">
        Loading attendance workspace...
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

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
            Manage classroom attendance in real time.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={() =>
            session
              ? loadLiveAttendance(session._id)
              : recoverActiveSession()
          }
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* NO ACTIVE SESSION */}

      {!session ? (
        <div className="content-card">

          <div className="card-toolbar">
            <div>
              <h2>Start New Session</h2>

              <p>
                Select the subject and check-in interval.
              </p>
            </div>

            <div className="entity-icon">
              <ClipboardCheck size={24} />
            </div>
          </div>

          <form onSubmit={startSession}>
            <div className="form-grid">

              <div className="form-group">
                <label>Select Subject</label>

                <select
                  id="live-attendance-subject"
                  required
                >
                  <option value="">
                    Choose subject
                  </option>

                  {subjects.map((subject) => (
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
                <label>Check-in Interval</label>

                <select
                  value={intervalMinutes}
                  onChange={(event) =>
                    setIntervalMinutes(event.target.value)
                  }
                >
                  {[5, 10, 15, 20, 30, 45, 60].map(
                    (minute) => (
                      <option
                        key={minute}
                        value={minute}
                      >
                        Every {minute} minutes
                      </option>
                    )
                  )}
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

                {starting
                  ? "Starting..."
                  : "Start Attendance"}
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
                {session.subjectId?.name ||
                  "Live Attendance Session"}
              </h2>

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
                      verticalAlign: "middle",
                    }}
                  />
                  Session Timer
                </h2>

                <p>
                  Live duration of the current attendance session.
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
                      verticalAlign: "middle",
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

                {qrLoading
                  ? "Generating..."
                  : "Refresh QR"}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
                padding: "20px 10px",
              }}
            >
              {qrToken ? (
                <>
                  <div
                    style={{
                      background: "#ffffff",
                      padding: 18,
                      borderRadius: 14,
                      border: "1px solid #e2e8f0",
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
                      fontSize: 13,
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

              <h3>{attendance.length}</h3>

              <p>Attendance Records</p>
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

              <h3>{partialCount}</h3>

              <p>Partial</p>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <Users />
              </div>

              <h3>{absentCount}</h3>

              <p>Absent</p>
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

                {ending
                  ? "Ending..."
                  : "End Session"}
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
                    {attendance.map((item) => {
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
                                  : "pending"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>

                          <td>
                            {item.totalCompletedCheckIns || 0}
                            {" / "}
                            {item.totalExpectedCheckIns || 0}
                          </td>

                          <td>
                            {item.markedAt
                              ? new Date(
                                  item.markedAt
                                ).toLocaleTimeString()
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
    </div>
  );
}