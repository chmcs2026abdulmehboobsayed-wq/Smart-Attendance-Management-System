import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

export default function LoginForm({
  role,
  title,
  description,
  redirectPath,
}) {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  const visibleInputStyle = {
    color: "#111827",
    background: "transparent",
    WebkitTextFillColor: "#111827",
    caretColor: "#4f46e5",
    opacity: 1,
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter email and password.");
      return;
    }

    setLoading(true);

    try {
      const result = await login(
        email.trim(),
        password,
        role.toLowerCase(),
        rememberMe
      );

      if (result?.success) {
        toast.success("Login successful!");
        navigate(redirectPath, { replace: true });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="sentinel-login-page">
      <div className="sentinel-login-card">
        <Link to="/" className="sentinel-login-brand">
          <div className="sentinel-brand-icon">
            <ShieldCheck size={27} />
          </div>

          <div>
            <h2>SENTINEL</h2>
            <span>SMART ATTENDANCE SYSTEM</span>
          </div>
        </Link>

        <div className="sentinel-login-heading">
          <span className="sentinel-login-role">{role} PORTAL</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="sentinel-field-label">Email Address</label>

          <div className="sentinel-input-wrapper">
            <Mail size={19} />
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              style={visibleInputStyle}
              required
            />
          </div>

          <label className="sentinel-field-label">Password</label>

          <div className="sentinel-input-wrapper">
            <LockKeyhole size={19} />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              style={visibleInputStyle}
              required
            />

            <button
              type="button"
              className="sentinel-password-toggle"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <div className="sentinel-login-options">
            <label className="sentinel-remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me</span>
            </label>

            <Link to="/forgot-password">Forgot Password?</Link>
          </div>

          <button
            type="submit"
            className="sentinel-login-button"
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle className="sentinel-spinner" size={19} />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {role.toLowerCase() === "student" && (
          <div
            style={{
              textAlign: "center",
              marginTop: 18,
              color: "#64748b",
              fontSize: 13,
            }}
          >
            New student?{" "}
            <Link
              to="/student-register"
              style={{
                color: "#4f46e5",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Create an account
            </Link>
          </div>
        )}

        <Link to="/" className="sentinel-back-home">
          Back to homepage
        </Link>

        <div className="sentinel-login-footer">
          Secure access • SENTINEL Attendance
        </div>
      </div>
    </main>
  );
}