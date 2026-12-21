import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Html5Qrcode } from "html5-qrcode";

import {
  Activity,
  CalendarCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  UserCheck,
  BookOpen,
  GraduationCap,
  Camera,
  QrCode,
  ShieldCheck,
} from "lucide-react";

import API from "../../services/api";
import { connectSocket } from "../../services/socket";

export default function LiveStudentAttendance() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerReady, setScannerReady] = useState(false);

  const loadSessions = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);

    try {
      const response = await API.get(
        "/attendance/student-active"
      );

      setSessions(
        Array.isArray(response.data?.sessions)
          ? response.data.sessions
          : []
      );

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load active attendance sessions"
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();

    const socket = connectSocket();

    const refreshSessions = () => {
      loadSessions(false);
    };

    if (socket) {
      socket.on("session_started", refreshSessions);
      socket.on("session_ended", refreshSessions);
    }

    const refreshInterval = setInterval(
      () => loadSessions(false),
      30000
    );

    const clockInterval = setInterval(
      () => setCurrentTime(Date.now()),
      1000
    );

    return () => {
      clearInterval(refreshInterval);
      clearInterval(clockInterval);

      if (socket) {
        socket.off("session_started", refreshSessions);
        socket.off("session_ended", refreshSessions);
      }
    };
  }, [loadSessions]);

  // QR SCANNER
  useEffect(() => {
    if (!scannerOpen) return;

    let scanner;
    let active = true;

    const startScanner = async () => {
      try {
        scanner = new Html5Qrcode("attendance-qr-reader");

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: {
              width: 230,
              height: 230,
            },
            aspectRatio: 1,
          },
          async (decodedText) => {
            if (!active) return;

            active = false;

            try {
              await scanner.stop();
            } catch {
              // Scanner may already be stopped.
            }

            setScannerReady(false);
            setScannerOpen(false);

            await scanQR(decodedText);
          },
          () => {}
        );

        if (active) {
          setScannerReady(true);
        }

      } catch (error) {
        console.error("Camera scanner error:", error);

        toast.error(
          "Camera unavailable. Please allow camera permission."
        );

        setScannerOpen(false);
      }
    };

    startScanner();

    return () => {
      active = false;

      if (scanner) {
        scanner
          .stop()
          .catch(() => {})
          .finally(() => {
            scanner.clear().catch(() => {});
          });
      }
    };
  }, [scannerOpen]);

  const scanQR = async (token) => {
    try {
      setProcessing("qr");

      const response = await API.post(
        "/attendance/qr/scan",
        { token }
      );

      toast.success(
        response.data?.message ||
          "Attendance marked successfully!"
      );

      await loadSessions(false);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "QR verification failed"
      );
    } finally {
      setProcessing("");
    }
  };

  const markAttendance = async (sessionId) => {
    try {
      setProcessing(sessionId);

      const response = await API.post(
        "/attendance/mark",
        { sessionId }
      );

      toast.success(
        response.data?.message ||
          "Attendance marked successfully"
      );

      await loadSessions(false);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to mark attendance"
      );
    } finally {
      setProcessing("");
    }
  };

  const checkIn = async (sessionId) => {
    try {
      setProcessing(sessionId);

      const response = await API.post(
        "/attendance/check-in",
        { sessionId }
      );

      toast.success(
        response.data?.message ||
          "Check-in completed successfully"
      );

      await loadSessions(false);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to complete check-in"
      );
    } finally {
      setProcessing("");
    }
  };

  const getNextCheckIn = (session) => {
    const interval = session.checkInIntervalMinutes || 15;
    const start = new Date(session.startTime).getTime();

    const elapsed = Math.max(0, currentTime - start);
    const elapsedMinutes = elapsed / 60000;
    const currentSlot = Math.floor(
      elapsedMinutes / interval
    );

    if (currentSlot < 1) {
      return {
        due: false,
        message: `First check-in available after ${interval} minutes`,
      };
    }

    const record = session.attendanceRecord;

    if (!record) {
      return {
        due: false,
        message: "Mark attendance first",
      };
    }

    const alreadyChecked = (
      record.checkIns || []
    ).some((item) => item.slot === currentSlot);

    if (alreadyChecked) {
      const nextSlotTime =
        start + (currentSlot + 1) * interval * 60000;

      const remaining = Math.max(
        0,
        Math.ceil(
          (nextSlotTime - currentTime) / 1000
        )
      );

      return {
        due: false,
        message: `Next check-in in ${Math.floor(
          remaining / 60
        )}m ${remaining % 60}s`,
      };
    }

    return {
      due: true,
      message: `Check-in slot ${currentSlot} is available`,
    };
  };

  const formatTime = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime())
      ? "—"
      : parsed.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
  };

  return (
    <div className="page-container">

      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            LIVE SYSTEM
          </span>

          <h1>Live Attendance</h1>

          <p>
            Scan your teacher's QR code to mark attendance.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={() => loadSessions()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* QR SCANNER */}

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>
              <QrCode
                size={21}
                style={{ verticalAlign: "middle" }}
              />{" "}
              Scan Attendance QR
            </h2>

            <p>
              Scan the current QR displayed by your teacher.
            </p>
          </div>

          <ShieldCheck size={24} />
        </div>

        {scannerOpen ? (
          <div
            style={{
              maxWidth: "420px",
              margin: "auto",
              padding: "16px",
            }}
          >
            <div
              id="attendance-qr-reader"
              style={{ width: "100%" }}
            />

            <p style={{ textAlign: "center" }}>
              {scannerReady
                ? "Camera active. Point it towards the QR."
                : "Starting camera..."}
            </p>

            <button
              className="btn-danger"
              style={{ width: "100%" }}
              onClick={() => setScannerOpen(false)}
            >
              Close Scanner
            </button>
          </div>
        ) : (
          <div
            style={{
              textAlign: "center",
              padding: "25px",
            }}
          >
            <Camera
              size={42}
              style={{ marginBottom: "12px" }}
            />

            <h3>Ready to scan?</h3>

            <p>
              Allow camera access when your browser asks.
            </p>

            <button
              className="btn-primary"
              onClick={() => setScannerOpen(true)}
              disabled={processing === "qr"}
            >
              <QrCode size={17} />

              {processing === "qr"
                ? "Verifying..."
                : "Open QR Scanner"}
            </button>
          </div>
        )}
      </div>

      {/* ACTIVE SESSIONS */}

      <div className="dashboard-welcome">
        <div>
          <span className="page-eyebrow">
            ATTENDANCE STATUS
          </span>

          <h2>Live Class Sessions</h2>

          <p>
            Session updates arrive through the live connection.
          </p>
        </div>

        <div className="welcome-icon">
          <Activity size={40} />
        </div>
      </div>

      {loading ? (
        <div className="loading-state">
          Loading active sessions...
        </div>
      ) : sessions.length === 0 ? (
        <div className="content-card">
          <div className="empty-state">
            <CalendarCheck size={40} />

            <h3>No active attendance sessions</h3>

            <p>
              When your teacher starts a session,
              it will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="entity-grid">
          {sessions.map((session) => {
            const record = session.attendanceRecord;
            const marked = Boolean(record);
            const status = record?.status || "not marked";

            const checkInInfo = getNextCheckIn(session);

            const completed =
              record?.totalCompletedCheckIns ??
              record?.checkIns?.length ??
              0;

            const expected =
              record?.totalExpectedCheckIns ?? 0;

            return (
              <article
                className="entity-card"
                key={session._id}
              >
                <div className="entity-card-top">
                  <div className="entity-icon">
                    <BookOpen size={24} />
                  </div>

                  <span className="status-badge active">
                    LIVE
                  </span>
                </div>

                <h3>
                  {session.subjectId?.name || "Subject"}
                </h3>

                <p>
                  {session.subjectId?.code ||
                    "Subject code unavailable"}
                </p>

                <div className="entity-card-meta">
                  <span>
                    <GraduationCap size={15} />

                    {session.classId?.name || "Class"}

                    {session.classId?.section
                      ? ` - ${session.classId.section}`
                      : ""}
                  </span>

                  <span>
                    <UserCheck size={15} />

                    {session.teacherId?.name || "Teacher"}
                  </span>

                  <span>
                    <Clock size={15} />

                    Started at {formatTime(session.startTime)}
                  </span>
                </div>

                <div className="live-attendance-info">
                  <div>
                    <span>Attendance</span>

                    <strong>
                      {marked
                        ? status.replace("_", " ")
                        : "Not marked"}
                    </strong>
                  </div>

                  {marked && (
                    <div>
                      <span>Check-ins</span>

                      <strong>
                        {completed}
                        {expected > 0
                          ? ` / ${expected}`
                          : ""}
                      </strong>
                    </div>
                  )}

                  <div>
                    <span>Interval</span>

                    <strong>
                      {session.checkInIntervalMinutes || 15}
                      {" "}minutes
                    </strong>
                  </div>
                </div>

                {!marked ? (
                  <button
                    className="btn-primary entity-card-button"
                    disabled={processing === session._id}
                    onClick={() =>
                      markAttendance(session._id)
                    }
                  >
                    <CalendarCheck size={17} />

                    {processing === session._id
                      ? "Processing..."
                      : "Mark Attendance"}
                  </button>
                ) : (
                  <>
                    <div className="check-in-status">
                      {checkInInfo.due ? (
                        <span className="status-badge pending">
                          Check-in available
                        </span>
                      ) : (
                        <span className="status-badge active">
                          <CheckCircle2 size={14} />

                          {checkInInfo.message}
                        </span>
                      )}
                    </div>

                    <button
                      className="btn-primary entity-card-button"
                      disabled={
                        processing === session._id ||
                        !checkInInfo.due
                      }
                      onClick={() => checkIn(session._id)}
                    >
                      <UserCheck size={17} />

                      {processing === session._id
                        ? "Processing..."
                        : "Complete Check-in"}
                    </button>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}