import { useEffect, useState } from "react";
import API from "../../services/api";
import "./StudentPerformance.css";

export default function StudentPerformance() {
    const [data, setData] = useState(null);
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        loadClasses();
    }, []);

    useEffect(() => {
        loadPerformance();
    }, [selectedClass]);

    const loadClasses = async () => {
        try {
            const response = await API.get("/admin/classes");

            const classList =
                response.data?.classes ||
                response.data?.data ||
                [];

            setClasses(classList);
        } catch (err) {
            console.error("Unable to load classes:", err);
        }
    };

    const loadPerformance = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get(
                "/admin/analytics/students",
                {
                    params: selectedClass
                        ? { classId: selectedClass }
                        : {}
                }
            );

            setData(response.data);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load student performance."
            );
        } finally {
            setLoading(false);
        }
    };

    const getPerformanceClass = (performance) => {
        return performance
            .toLowerCase()
            .replaceAll(" ", "-");
    };

    if (loading) {
        return (
            <div className="student-performance-loading">
                Loading student performance...
            </div>
        );
    }

    if (error) {
        return (
            <div className="student-performance-error">
                <p>{error}</p>
                <button onClick={loadPerformance}>
                    Retry
                </button>
            </div>
        );
    }

    const overview = data?.overview || {};
    const students = data?.students || [];

    return (
        <div className="student-performance-page">

            <header className="student-performance-header">
                <div>
                    <span>ADMIN INTELLIGENCE</span>
                    <h1>Student Performance</h1>
                    <p>
                        Monitor individual student attendance
                        and performance.
                    </p>
                </div>

                <button onClick={loadPerformance}>
                    ↻ Refresh
                </button>
            </header>

            <section className="student-performance-stats">

                <div className="student-performance-card">
                    <span>Total Students</span>
                    <h2>{overview.totalStudents || 0}</h2>
                </div>

                <div className="student-performance-card">
                    <span>Average Attendance</span>
                    <h2>{overview.averageAttendance || 0}%</h2>
                </div>

                <div className="student-performance-card warning">
                    <span>Below 75%</span>
                    <h2>{overview.lowAttendance || 0}</h2>
                </div>

                <div className="student-performance-card success">
                    <span>Excellent Students</span>
                    <h2>{overview.excellentStudents || 0}</h2>
                </div>

            </section>

            <section className="student-performance-filter">
                <div>
                    <h2>Student Records</h2>
                    <p>Filter student performance by class.</p>
                </div>

                <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                >
                    <option value="">All Classes</option>

                    {classes.map((item) => (
                        <option
                            key={item._id}
                            value={item._id}
                        >
                            {item.name} - {item.section}
                        </option>
                    ))}
                </select>
            </section>

            <section className="student-performance-table-section">

                <div className="student-performance-table-wrapper">
                    <table className="student-performance-table">

                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Student ID</th>
                                <th>Class</th>
                                <th>Sessions</th>
                                <th>Present</th>
                                <th>Late</th>
                                <th>Absent</th>
                                <th>Pending</th>
                                <th>Attendance</th>
                                <th>Performance</th>
                            </tr>
                        </thead>

                        <tbody>
                            {students.map((student) => (
                                <tr key={student.studentId}>

                                    <td>
                                        <strong>{student.name}</strong>
                                        <small>{student.email}</small>
                                    </td>

                                    <td>
                                        {student.collegeId || "—"}
                                    </td>

                                    <td>
                                        {student.className} - {student.section}
                                    </td>

                                    <td>{student.totalSessions}</td>
                                    <td>{student.present + student.partial}</td>
                                    <td>{student.late}</td>
                                    <td>{student.absent}</td>
                                    <td>{student.pending}</td>

                                    <td>
                                        <div className="student-performance-percentage">
                                            <strong>
                                                {student.attendancePercentage}%
                                            </strong>

                                            <div className="student-performance-progress">
                                                <div
                                                    style={{
                                                        width: `${Math.min(
                                                            student.attendancePercentage,
                                                            100
                                                        )}%`
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </td>

                                    <td>
                                        <span
                                            className={`student-performance-badge ${getPerformanceClass(
                                                student.performance
                                            )}`}
                                        >
                                            {student.performance}
                                        </span>
                                    </td>

                                </tr>
                            ))}

                            {students.length === 0 && (
                                <tr>
                                    <td colSpan="10">
                                        No student records available.
                                    </td>
                                </tr>
                            )}

                        </tbody>

                    </table>
                </div>

            </section>

        </div>
    );
}