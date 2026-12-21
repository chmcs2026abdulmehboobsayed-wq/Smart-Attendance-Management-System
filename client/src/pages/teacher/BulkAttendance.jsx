import { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import toast from "react-hot-toast";

export default function BulkAttendance() {
    const [session, setSession] = useState(null);
    const [students, setStudents] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [selected, setSelected] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const loadData = async () => {
        try {
            setLoading(true);

            const activeResponse = await API.get("/attendance/active");

            const activeSession =
                activeResponse.data?.session || null;

            if (!activeSession?._id) {
                setSession(null);
                setStudents([]);
                setAttendance([]);
                return;
            }

            setSession(activeSession);

            const [studentResponse, attendanceResponse] =
                await Promise.all([
                    API.get(
                        `/teacher/classes/${activeSession.classId}/students`
                    ),
                    API.get(
                        `/attendance/live/${activeSession._id}`
                    )
                ]);

            setStudents(studentResponse.data?.students || []);

            setAttendance(
                attendanceResponse.data?.attendance || []
            );

            setSelected([]);

        } catch (error) {
            console.error("Bulk attendance loading error:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to load attendance data."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const markedIds = useMemo(
        () => new Set(
            attendance.map(record =>
                String(
                    record.studentId?._id ||
                    record.studentId
                )
            )
        ),
        [attendance]
    );

    const pendingStudents = useMemo(
        () => students.filter(student =>
            !markedIds.has(String(student.id))
        ),
        [students, markedIds]
    );

    const filteredStudents = useMemo(() => {
        const value = search.toLowerCase().trim();

        if (!value) return pendingStudents;

        return pendingStudents.filter(student =>
            student.name?.toLowerCase().includes(value) ||
            student.email?.toLowerCase().includes(value) ||
            String(student.studentId || "")
                .toLowerCase()
                .includes(value)
        );
    }, [pendingStudents, search]);

    const toggleStudent = id => {
        setSelected(previous =>
            previous.includes(id)
                ? previous.filter(item => item !== id)
                : [...previous, id]
        );
    };

    const selectAll = () => {
        const visibleIds = filteredStudents.map(
            student => String(student.id)
        );

        const allSelected = visibleIds.every(
            id => selected.includes(id)
        );

        if (allSelected) {
            setSelected(previous =>
                previous.filter(id => !visibleIds.includes(id))
            );
        } else {
            setSelected(previous => [
                ...new Set([...previous, ...visibleIds])
            ]);
        }
    };

    const submitBulkAttendance = async () => {
        if (!session?._id || selected.length === 0) {
            toast.warning("Select at least one student.");
            return;
        }

        try {
            setSaving(true);

            const response = await API.post(
                "/attendance/bulk-mark",
                {
                    sessionId: session._id,
                    studentIds: selected
                }
            );

            const summary = response.data?.summary || {};

            toast.success(
                `${summary.marked || 0} students marked successfully.`
            );

            if (summary.alreadyMarked > 0) {
                toast.info(
                    `${summary.alreadyMarked} students were already marked.`
                );
            }

            if (summary.notEnrolled > 0) {
                toast.warning(
                    `${summary.notEnrolled} students were not enrolled.`
                );
            }

            await loadData();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Bulk attendance failed."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <p>Loading bulk attendance...</p>
            </div>
        );
    }

    if (!session) {
        return (
            <div className="page-container">
                <div className="content-card">
                    <h2>Bulk Attendance</h2>
                    <p>
                        No active attendance session found.
                        Start a session first.
                    </p>
                    <button
                        className="btn btn-primary"
                        onClick={() =>
                            window.location.href = "/teacher/attendance"
                        }
                    >
                        Open Live Attendance
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1>Bulk Attendance</h1>
                    <p>
                        {session.subjectId?.name || "Active Subject"}
                        {" · "}
                        {session.classId?.name || "Active Class"}
                    </p>
                </div>

                <button
                    className="btn btn-secondary"
                    onClick={loadData}
                    disabled={saving}
                >
                    Refresh
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <h3>Total Students</h3>
                    <h2>{students.length}</h2>
                </div>

                <div className="stat-card">
                    <h3>Already Marked</h3>
                    <h2>{markedIds.size}</h2>
                </div>

                <div className="stat-card">
                    <h3>Not Marked</h3>
                    <h2>{pendingStudents.length}</h2>
                </div>

                <div className="stat-card">
                    <h3>Selected</h3>
                    <h2>{selected.length}</h2>
                </div>
            </div>

            <div className="content-card">
                <div className="bulk-attendance-toolbar">
                    <input
                        type="text"
                        placeholder="Search student name, email or ID..."
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                    <button
                        className="btn btn-secondary"
                        onClick={selectAll}
                        disabled={filteredStudents.length === 0}
                    >
                        {filteredStudents.every(student =>
                            selected.includes(String(student.id))
                        )
                            ? "Deselect Visible"
                            : "Select All Visible"}
                    </button>
                </div>

                {pendingStudents.length === 0 ? (
                    <div className="bulk-empty">
                        <h3>All students are marked!</h3>
                        <p>
                            There are no pending students in this session.
                        </p>
                    </div>
                ) : (
                    <div className="bulk-student-list">
                        {filteredStudents.map(student => {
                            const id = String(student.id);

                            return (
                                <label
                                    className="bulk-student-row"
                                    key={id}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selected.includes(id)}
                                        onChange={() =>
                                            toggleStudent(id)
                                        }
                                    />

                                    <div>
                                        <strong>{student.name}</strong>
                                        <small>{student.email}</small>
                                    </div>

                                    <span>
                                        {student.studentId || "Student"}
                                    </span>
                                </label>
                            );
                        })}

                        {filteredStudents.length === 0 && (
                            <p className="bulk-empty">
                                No matching pending students found.
                            </p>
                        )}
                    </div>
                )}

                <div className="bulk-attendance-footer">
                    <span>
                        {selected.length} student(s) selected
                    </span>

                    <button
                        className="btn btn-primary"
                        onClick={submitBulkAttendance}
                        disabled={saving || selected.length === 0}
                    >
                        {saving
                            ? "Marking Attendance..."
                            : `Mark ${selected.length} Students Present`}
                    </button>
                </div>
            </div>
        </div>
    );
}