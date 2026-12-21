import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function ProtectedRoute({
  allowedRoles = [],
  children,
}) {
  const {
    user,
    token,
    role,
    loading,
  } = useAuth();

  if (loading) {
    return (
      <div className="loading-state">
        <div className="loading-spinner" />
        <p>Verifying your session...</p>
      </div>
    );
  }

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  const normalizedRole = (
    role ||
    user.role ||
    user.userRole ||
    ""
  ).toLowerCase();

  const permittedRoles = allowedRoles.map((item) =>
    item.toLowerCase()
  );

  if (
    permittedRoles.length > 0 &&
    !permittedRoles.includes(normalizedRole)
  ) {
    if (normalizedRole === "admin") {
      return <Navigate to="/admin/dashboard" replace />;
    }

    if (normalizedRole === "teacher") {
      return <Navigate to="/teacher/dashboard" replace />;
    }

    if (normalizedRole === "student") {
      return <Navigate to="/student/dashboard" replace />;
    }

    return <Navigate to="/login" replace />;
  }

  return children || <Outlet />;
}