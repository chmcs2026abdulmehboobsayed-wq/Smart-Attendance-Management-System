import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import ProtectedRoute from "./components/common/ProtectedRoute";
import DashboardLayout from "./components/common/DashboardLayout";
import Announcements from "./components/common/Announcements";
import CorrectionRequests from "./components/common/CorrectionRequests";
import Profile from "./components/common/Profile";

import Notifications from "./components/notification/Notifications";
import GlobalNotificationListener from "./components/notification/GlobalNotificationListener";

import RoleSelection from "./pages/RoleSelection";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Admin
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageStudents from "./pages/admin/ManageStudents";
import ManageTeachers from "./pages/admin/ManageTeachers";
import ManageClasses from "./pages/admin/ManageClasses";
import ManageSubjects from "./pages/admin/ManageSubjects";
import StudentEnrollment from "./pages/admin/StudentEnrollment";
import AttendanceReports from "./pages/admin/AttendanceReports";
import AuditHistory from "./pages/admin/AuditHistory";
import AdminAnnouncements from "./pages/admin/AdminAnnouncements";
import CorrectionReview from "./pages/admin/CorrectionReview";
import ClassAnalytics from "./pages/admin/ClassAnalytics";
import StudentPerformance from "./pages/admin/StudentPerformance";
import ExportCenter from "./pages/admin/ExportCenter";
import RegistrationRequests from "./pages/admin/RegistrationRequests";
import AdminAttendanceCalendar from "./pages/admin/AdminAttendanceCalendar";

// Teacher
import TeacherLogin from "./pages/teacher/TeacherLogin";
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import TeacherAnalytics from "./pages/teacher/TeacherAnalytics";
import TeacherClasses from "./pages/teacher/MyClasses";
import ClassStudents from "./pages/teacher/ClassStudents";
import TeacherSubjects from "./pages/teacher/MySubjects";
import TeacherSubjectDetails from "./pages/teacher/SubjectDetails";
import LiveAttendance from "./pages/teacher/LiveAttendance";
import TeacherAttendanceHistory from "./pages/teacher/AttendanceHistory";
import ClassroomResources from "./pages/teacher/ClassroomResources";
import BulkAttendance from "./pages/teacher/BulkAttendance";

// Student
import StudentLogin from "./pages/student/StudentLogin";
import StudentRegistration from "./pages/student/StudentRegistration";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentClasses from "./pages/student/MyClasses";
import StudentSubjects from "./pages/student/MySubjects";
import StudentSubjectDetails from "./pages/student/SubjectDetails";
import MyAttendance from "./pages/student/MyAttendance";
import StudentAttendanceHistory from "./pages/student/AttendanceHistory";
import AttendanceCorrections from "./pages/student/AttendanceCorrections";
import StudyMaterial from "./pages/student/StudyMaterial";
import StudentProfile from "./pages/student/StudentProfile";
import LiveStudentAttendance from "./pages/student/LiveStudentAttendance";
import StudentAnalytics from "./pages/student/StudentAnalytics";
import AttendanceCalendar from "./pages/student/AttendanceCalendar";
import AttendancePrediction from "./pages/student/AttendancePrediction";
import StudentActivityTimeline from "./pages/student/StudentActivityTimeline";

export default function App() {
  return (
    <BrowserRouter>
      <GlobalNotificationListener />

      <Routes>
        {/* PUBLIC ROUTES */}
        <Route path="/" element={<RoleSelection />} />
        <Route path="/roles" element={<RoleSelection />} />
        <Route path="/login" element={<RoleSelection />} />

        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/teacher-login" element={<TeacherLogin />} />
        <Route path="/student-login" element={<StudentLogin />} />

        <Route
          path="/student-register"
          element={<StudentRegistration />}
        />

        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* ADMIN ROUTES */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />

            <Route path="/admin/students" element={<ManageStudents />} />
            <Route path="/admin/teachers" element={<ManageTeachers />} />
            <Route path="/admin/classes" element={<ManageClasses />} />
            <Route path="/admin/subjects" element={<ManageSubjects />} />

            <Route
              path="/admin/registration-requests"
              element={<RegistrationRequests />}
            />

            <Route
              path="/admin/class-analytics"
              element={<ClassAnalytics />}
            />

            <Route
              path="/admin/student-performance"
              element={<StudentPerformance />}
            />

            <Route
              path="/admin/export-center"
              element={<ExportCenter />}
            />

            <Route
              path="/admin/enrollments"
              element={<StudentEnrollment />}
            />

            <Route
              path="/admin/reports"
              element={<AttendanceReports />}
            />

            {/* ADMIN ATTENDANCE CALENDAR */}
            <Route
              path="/admin/calendar"
              element={<AdminAttendanceCalendar />}
            />

            <Route path="/admin/audit" element={<AuditHistory />} />
            <Route path="/admin/audit-history" element={<AuditHistory />} />

            <Route
              path="/admin/announcements"
              element={<AdminAnnouncements />}
            />

            <Route
              path="/admin/announcements-view"
              element={<Announcements />}
            />

            <Route
              path="/admin/corrections"
              element={<CorrectionReview />}
            />

            <Route
              path="/admin/notifications"
              element={<Notifications />}
            />

            <Route path="/admin/profile" element={<Profile />} />
          </Route>
        </Route>

        {/* TEACHER ROUTES */}
        <Route element={<ProtectedRoute allowedRoles={["teacher"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/teacher" element={<TeacherDashboard />} />
            <Route path="/teacher/dashboard" element={<TeacherDashboard />} />

            <Route
              path="/teacher/analytics"
              element={<TeacherAnalytics />}
            />

            <Route
              path="/teacher/classes"
              element={<TeacherClasses />}
            />

            <Route
              path="/teacher/classes/:classId/students"
              element={<ClassStudents />}
            />

            <Route
              path="/teacher/subjects"
              element={<TeacherSubjects />}
            />

            <Route
              path="/teacher/subjects/:subjectId"
              element={<TeacherSubjectDetails />}
            />

            <Route
              path="/teacher/bulk-attendance"
              element={<BulkAttendance />}
            />

            <Route
              path="/teacher/attendance"
              element={<LiveAttendance />}
            />

            <Route
              path="/teacher/history"
              element={<TeacherAttendanceHistory />}
            />

            <Route
              path="/teacher/resources"
              element={<ClassroomResources />}
            />

            <Route
              path="/teacher/corrections"
              element={<CorrectionRequests />}
            />

            <Route
              path="/teacher/announcements"
              element={<Announcements />}
            />

            <Route
              path="/teacher/notifications"
              element={<Notifications />}
            />

            <Route path="/teacher/profile" element={<Profile />} />
          </Route>
        </Route>

        {/* STUDENT ROUTES */}
        <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/dashboard" element={<StudentDashboard />} />

            <Route
              path="/student/classes"
              element={<StudentClasses />}
            />

            <Route
              path="/student/subjects"
              element={<StudentSubjects />}
            />

            <Route
              path="/student/subjects/:subjectId"
              element={<StudentSubjectDetails />}
            />

            <Route
              path="/student/live-attendance"
              element={<LiveStudentAttendance />}
            />

            <Route
              path="/student/attendance"
              element={<MyAttendance />}
            />

            <Route
              path="/student/analytics"
              element={<StudentAnalytics />}
            />

            <Route
              path="/student/calendar"
              element={<AttendanceCalendar />}
            />

            <Route
              path="/student/prediction"
              element={<AttendancePrediction />}
            />

            <Route
              path="/student/activity"
              element={<StudentActivityTimeline />}
            />

            <Route
              path="/student/history"
              element={<StudentAttendanceHistory />}
            />

            <Route
              path="/student/corrections"
              element={<AttendanceCorrections />}
            />

            <Route
              path="/student/materials"
              element={<StudyMaterial />}
            />

            <Route
              path="/student/announcements"
              element={<Announcements />}
            />

            <Route
              path="/student/notifications"
              element={<Notifications />}
            />

            <Route
              path="/student/profile"
              element={<StudentProfile />}
            />
          </Route>
        </Route>

        {/* FALLBACK */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}