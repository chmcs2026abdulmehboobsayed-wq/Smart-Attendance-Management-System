import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
    CalendarCheck,
    RefreshCw,
    TrendingUp,
    CheckCircle2,
    XCircle,
    Clock,
    AlertCircle,
    BookOpen,
    ShieldAlert,
    ShieldCheck,
    AlertTriangle
} from "lucide-react";

import API from "../../services/api";

export default function MyAttendance() {
    const [summary, setSummary] = useState(null);
    const [subjectBreakdown, setSubjectBreakdown] = useState([]);
    const [shortageAlerts, setShortageAlerts] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [requiredAttendance, setRequiredAttendance] = useState(75);
    const [loading, setLoading] = useState(true);

    const loadAttendance = useCallback(async () => {
        try {
            setLoading(true);

            const response = await API.get(
                "/attendance/my-summary"
            );

            setSummary(response.data?.summary || null);
            setSubjectBreakdown(
                response.data?.subjectBreakdown || []
            );
            setShortageAlerts(
                response.data?.shortageAlerts || []
            );
            setAttendance(
                response.data?.attendance || []
            );

            setRequiredAttendance(
                response.data?.requiredAttendance || 75
            );

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to load attendance summary"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAttendance();
    }, [loadAttendance]);

    const percentage =
        summary?.attendancePercentage || 0;

    const getStatusClass = status => {
        switch (status) {
            case "present":
                return "present";
            case "late":
                return "late";
            case "partial":
                return "pending";
            case "absent":
                return "inactive";
            default:
                return "pending";
        }
    };

    const getAlertClass = level => {
        if (level === "critical") return "critical";
        if (level === "warning") return "warning";
        return "safe";
    };

    const getPercentageColor = value => {
        if (value >= requiredAttendance) return "#16a34a";
        if (value >= 60) return "#d97706";
        return "#dc2626";
    };

    const formatDate = date => {
        if (!date) return "—";

        const parsed = new Date(date);

        return Number.isNaN(parsed.getTime())
            ? "—"
            : parsed.toLocaleString();
    };

    return (
        <div className="page-container">

            {/* HEADER */}

            <div className="page-header">
                <div>
                    <span className="page-eyebrow">
                        MY ACADEMICS
                    </span>

                    <h1>My Attendance</h1>

                    <p>
                        Monitor your attendance and avoid shortages.
                    </p>
                </div>

                <button
                    className="btn-secondary"
                    onClick={loadAttendance}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {/* SHORTAGE ALERT */}

            <div className="content-card shortage-alert-card">

                <div className="card-toolbar">
                    <div>
                        <h2>
                            <ShieldAlert
                                size={20}
                                style={{
                                    display: "inline",
                                    marginRight: 8,
                                    verticalAlign: "middle"
                                }}
                            />
                            Attendance Shortage Alerts
                        </h2>

                        <p>
                            Subjects where your attendance needs improvement.
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="loading-state">
                        Checking attendance status...
                    </div>
                ) : shortageAlerts.length === 0 ? (
                    <div className="shortage-safe-message">
                        <ShieldCheck size={30} />

                        <div>
                            <strong>
                                No attendance shortage detected!
                            </strong>

                            <p>
                                All subjects with completed sessions
                                are currently at or above{" "}
                                {requiredAttendance}%.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="shortage-alert-list">

                        {shortageAlerts.map(subject => (
                            <div
                                key={subject.subjectId}
                                className={`shortage-alert-item ${getAlertClass(
                                    subject.alertLevel
                                )}`}
                            >
                                <div className="shortage-alert-icon">
                                    {subject.alertLevel === "critical"
                                        ? <AlertTriangle size={22} />
                                        : <AlertCircle size={22} />
                                    }
                                </div>

                                <div className="shortage-alert-content">

                                    <div className="shortage-alert-heading">
                                        <strong>
                                            {subject.subjectName}
                                        </strong>

                                        <span>
                                            {subject.attendancePercentage}%
                                        </span>
                                    </div>

                                    <p>
                                        {subject.message}
                                    </p>

                                    <div className="shortage-alert-extra">
                                        Attend the next{" "}
                                        <strong>
                                            {subject.requiredClasses}
                                        </strong>{" "}
                                        consecutive classes to reach{" "}
                                        {requiredAttendance}%,
                                        assuming no further absences.
                                    </div>

                                    <div className="subject-progress-track">
                                        <div
                                            className="subject-progress-fill"
                                            style={{
                                                width: `${subject.attendancePercentage}%`,
                                                background: getPercentageColor(
                                                    subject.attendancePercentage
                                                )
                                            }}
                                        />
                                    </div>

                                    <small>
                                        {subject.attended} attended out of{" "}
                                        {subject.totalSessions} completed sessions.
                                    </small>

                                </div>
                            </div>
                        ))}

                    </div>
                )}
            </div>

            {/* OVERALL PERCENTAGE */}

            <div className="content-card attendance-percentage-card">

                <div className="card-toolbar">
                    <div>
                        <h2>Overall Attendance</h2>

                        <p>
                            Your attendance across completed sessions.
                        </p>
                    </div>

                    <TrendingUp size={24} />
                </div>

                <div className="attendance-percentage-layout">

                    <div
                        className="attendance-percentage-circle"
                        style={{
                            background: `conic-gradient(
                                ${getPercentageColor(percentage)}
                                ${percentage * 3.6}deg,
                                #e2e8f0 0deg
                            )`
                        }}
                    >
                        <div>
                            <strong>
                                {loading ? "—" : `${percentage}%`}
                            </strong>

                            <span>Attendance</span>
                        </div>
                    </div>

                    <div className="attendance-percentage-details">

                        <div>
                            <span>Total Sessions</span>
                            <strong>
                                {summary?.totalSessions || 0}
                            </strong>
                        </div>

                        <div>
                            <span>Attended Sessions</span>
                            <strong>
                                {summary?.attended || 0}
                            </strong>
                        </div>

                        <div>
                            <span>Absent Sessions</span>
                            <strong>
                                {summary?.absent || 0}
                            </strong>
                        </div>

                        <div>
                            <span>Pending Review</span>
                            <strong>
                                {summary?.pendingReview || 0}
                            </strong>
                        </div>

                    </div>
                </div>

                <div className="attendance-percentage-note">
                    <AlertCircle size={16} />

                    <span>
                        Required attendance: {requiredAttendance}%.
                        Present, late and partial sessions count as attended.
                        Pending review is excluded.
                    </span>
                </div>
            </div>

            {/* STATUS CARDS */}

            <div className="stats-grid">

                <div className="stat-card">
                    <div className="stat-icon">
                        <CheckCircle2 size={21} />
                    </div>

                    <div>
                        <span>Present</span>
                        <h2>{summary?.present || 0}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <Clock size={21} />
                    </div>

                    <div>
                        <span>Late</span>
                        <h2>{summary?.late || 0}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <CalendarCheck size={21} />
                    </div>

                    <div>
                        <span>Partial</span>
                        <h2>{summary?.partial || 0}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <XCircle size={21} />
                    </div>

                    <div>
                        <span>Absent</span>
                        <h2>{summary?.absent || 0}</h2>
                    </div>
                </div>

            </div>

            {/* SUBJECT BREAKDOWN */}

            <div className="content-card">

                <div className="card-toolbar">
                    <div>
                        <h2>Subject-wise Attendance</h2>

                        <p>
                            Attendance percentage for every subject.
                        </p>
                    </div>

                    <BookOpen size={22} />
                </div>

                {loading ? (
                    <div className="loading-state">
                        Loading subject statistics...
                    </div>
                ) : subjectBreakdown.length === 0 ? (
                    <div className="empty-state">
                        <BookOpen size={35} />
                        <h3>No subject records</h3>
                    </div>
                ) : (
                    <div className="subject-attendance-list">

                        {subjectBreakdown.map(subject => (
                            <div
                                className="subject-attendance-item"
                                key={subject.subjectId}
                            >
                                <div className="subject-attendance-header">

                                    <div>
                                        <strong>
                                            {subject.subjectName}
                                        </strong>

                                        <span>
                                            {subject.subjectCode || "Subject"}
                                        </span>
                                    </div>

                                    <strong>
                                        {subject.attendancePercentage}%
                                    </strong>

                                </div>

                                <div className="subject-progress-track">
                                    <div
                                        className="subject-progress-fill"
                                        style={{
                                            width: `${subject.attendancePercentage}%`,
                                            background: getPercentageColor(
                                                subject.attendancePercentage
                                            )
                                        }}
                                    />
                                </div>

                                <small>
                                    {subject.attended} attended out of{" "}
                                    {subject.totalSessions} sessions
                                </small>

                            </div>
                        ))}

                    </div>
                )}
            </div>

            {/* ATTENDANCE HISTORY */}

            <div className="content-card">

                <div className="card-toolbar">
                    <div>
                        <h2>Attendance History</h2>

                        <p>
                            Your completed classroom sessions.
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="loading-state">
                        Loading attendance history...
                    </div>
                ) : attendance.length === 0 ? (
                    <div className="empty-state">
                        <CalendarCheck size={35} />

                        <h3>No attendance records</h3>
                    </div>
                ) : (
                    <div className="table-wrapper">

                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Subject</th>
                                    <th>Class</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {attendance.map(item => {
                                    const session = item.sessionId || {};

                                    return (
                                        <tr key={item._id}>
                                            <td>
                                                {formatDate(session.startTime)}
                                            </td>

                                            <td>
                                                {session.subjectId?.name || "—"}
                                            </td>

                                            <td>
                                                {session.classId?.name || "—"}
                                                {session.classId?.section
                                                    ? ` - ${session.classId.section}`
                                                    : ""}
                                            </td>

                                            <td>
                                                <span
                                                    className={`status-badge ${getStatusClass(
                                                        item.status
                                                    )}`}
                                                >
                                                    {item.status.replace("_", " ")}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                    </div>
                )}
            </div>

        </div>
    );
}