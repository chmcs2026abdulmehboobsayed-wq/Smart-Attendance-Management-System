import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../services/api";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const requirements = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8 && password.length <= 128,
    },
    {
      label: "One uppercase letter",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter",
      valid: /[a-z]/.test(password),
    },
    {
      label: "One number",
      valid: /[0-9]/.test(password),
    },
    {
      label: "One special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const strength = requirements.filter((item) => item.valid).length;
  const passwordValid = strength === requirements.length;
  const passwordsMatch =
    password.length > 0 && password === confirmPassword;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!passwordValid) {
      toast.error("Please create a stronger password.");
      return;
    }

    if (!passwordsMatch) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.post("/auth/reset-password", {
        token,
        password,
      });

      toast.success(
        response.data.message || "Password updated successfully."
      );

      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Password reset failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="sentinel-login-page">
      <div className="sentinel-login-card sentinel-reset-card">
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
          <span className="sentinel-login-role">
            ACCOUNT SECURITY
          </span>

          <h1>Create New Password</h1>
          <p>Choose a strong password to protect your account.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="sentinel-field-label">
            New Password
          </label>

          <div className="sentinel-input-wrapper">
            <LockKeyhole size={19} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              maxLength={128}
              required
            />

            <button
              type="button"
              className="sentinel-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {password.length > 0 && (
            <div className="sentinel-password-strength">
              <div className="sentinel-strength-bars">
                {[1, 2, 3, 4, 5].map((level) => (
                  <span
                    key={level}
                    className={level <= strength ? "active" : ""}
                  />
                ))}
              </div>

              <small>
                {strength <= 2
                  ? "Weak password"
                  : strength <= 4
                  ? "Almost there"
                  : "Strong password"}
              </small>
            </div>
          )}

          <div className="sentinel-password-requirements">
            {requirements.map((item) => (
              <div key={item.label}>
                {item.valid ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <XCircle size={15} />
                )}
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <label className="sentinel-field-label">
            Confirm Password
          </label>

          <div className="sentinel-input-wrapper">
            <LockKeyhole size={19} />

            <input
              type={showConfirm ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              maxLength={128}
              required
            />

            <button
              type="button"
              className="sentinel-password-toggle"
              onClick={() => setShowConfirm(!showConfirm)}
              aria-label="Toggle confirmation password visibility"
            >
              {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {confirmPassword.length > 0 && (
            <p
              className={
                passwordsMatch
                  ? "sentinel-password-match success"
                  : "sentinel-password-match error"
              }
            >
              {passwordsMatch
                ? "Passwords match"
                : "Passwords do not match"}
            </p>
          )}

          <button
            type="submit"
            className="sentinel-login-button"
            disabled={!passwordValid || !passwordsMatch || loading}
          >
            {loading ? "Updating Password..." : "Update Password"}
          </button>
        </form>

        <Link to="/login" className="sentinel-back-home">
          <ArrowLeft size={15} />
          Back to Login
        </Link>
      </div>
    </main>
  );
}