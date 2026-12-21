import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import API from "../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email.trim()) {
      toast.error("Enter your registered email.");
      return;
    }

    setLoading(true);
    setResetToken("");

    try {
      const response = await API.post("/auth/forgot-password", {
        email: email.trim(),
      });

      setResetToken(response.data.resetToken);
      toast.success("Reset link generated.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to generate reset link."
      );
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
          <span className="sentinel-login-role">ACCOUNT RECOVERY</span>
          <h1>Forgot Password?</h1>
          <p>Enter your registered email to generate a reset link.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="sentinel-field-label">Email Address</label>

          <div className="sentinel-input-wrapper">
            <Mail size={19} />
            <input
              type="email"
              placeholder="Enter registered email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="sentinel-login-button"
            disabled={loading}
          >
            {loading ? "Generating..." : "Generate Reset Link"}
          </button>
        </form>

        {resetToken && (
          <div className="sentinel-reset-result">
            <p>Reset link generated for this demo:</p>
            <Link to={`/reset-password/${resetToken}`}>
              Open Password Reset Page
            </Link>
          </div>
        )}

        <Link to="/login" className="sentinel-back-home">
          <ArrowLeft size={15} /> Back to Login
        </Link>
      </div>
    </main>
  );
}