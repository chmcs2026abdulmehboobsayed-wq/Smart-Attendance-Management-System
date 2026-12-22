import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  UserRound,
  IdCard,
  ShieldCheck,
  BookOpen,
} from "lucide-react";

import toast from "react-hot-toast";
import API from "../../services/api";
import "./student-registration.css";

const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Computer Engineering",
  "Artificial Intelligence & Data Science",
  "Artificial Intelligence & Machine Learning",
  "Data Science",
  "Electronics & Telecommunication",
  "Electronics Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Chemical Engineering",
  "B.Com",
  "B.A.",
  "B.Sc.",
  "BMS",
  "BBA",
];

export default function StudentRegistration() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    studentId: "",
    academicYear: "",
    department: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) => {
    setForm((current) => ({
      ...current,
      [field]: event.target.value,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (form.password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    if (!form.academicYear || !form.department) {
      toast.error("Please select your year and department.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/auth/register/student", {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        studentId: form.studentId.trim(),
        academicYear: form.academicYear,
        department: form.department,
        password: form.password,
      });

      toast.success(
        response.data?.message || "Registration submitted successfully."
      );

      navigate("/student-login", {
        replace: true,
        state: {
          registrationSubmitted: true,
        },
      });
    } catch (error) {
      console.error("Registration error:", error);

      let message = "Registration failed. Please try again.";

      if (error.response?.data?.message) {
        message = error.response.data.message;
      } else if (error.code === "ERR_NETWORK") {
        message = "Cannot connect to server. Check your network connection.";
      } else if (error.code === "ECONNABORTED") {
        message = "Request timed out. Please try again.";
      }

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="sentinel-register-page">
      <section className="sentinel-register-card">
        <Link
          to="/student-login"
          className="sentinel-register-back"
        >
          <ArrowLeft size={17} />
          Back to student login
        </Link>

        <div className="sentinel-register-brand">
          <span>
            <ShieldCheck size={25} />
          </span>

          <div>
            <b>SENTINEL</b>
            <small>SMART ATTENDANCE SYSTEM</small>
          </div>
        </div>

        <div className="sentinel-register-heading">
          <span>STUDENT PORTAL</span>
          <h1>Create your account</h1>
          <p>
            Submit your details for administrator approval.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="sentinel-register-form"
        >
          <label>
            Full name

            <div className="sentinel-register-input">
              <UserRound size={18} />

              <input
                value={form.name}
                onChange={update("name")}
                placeholder="Enter your full name"
                minLength={2}
                maxLength={100}
                autoComplete="name"
                required
              />
            </div>
          </label>

          <label>
            Email address

            <div className="sentinel-register-input">
              <Mail size={18} />

              <input
                type="email"
                value={form.email}
                onChange={update("email")}
                placeholder="Enter your email"
                autoComplete="email"
                required
              />
            </div>
          </label>

          <label>
            Student ID / Roll number

            <div className="sentinel-register-input">
              <IdCard size={18} />

              <input
                value={form.studentId}
                onChange={update("studentId")}
                placeholder="Enter your student ID"
                maxLength={40}
                required
              />
            </div>
          </label>

          <label>
            Academic Year

            <div className="sentinel-register-input">
              <BookOpen size={18} />

              <select
                value={form.academicYear}
                onChange={update("academicYear")}
                required
              >
                <option value="">Select your year</option>
                <option value="FY">First Year (FY)</option>
                <option value="SY">Second Year (SY)</option>
                <option value="TY">Third Year (TY)</option>
                <option value="FINAL">Fourth Year (Final Year)</option>
              </select>
            </div>
          </label>

          <label>
            Department

            <div className="sentinel-register-input">
              <GraduationCap size={18} />

              <select
                value={form.department}
                onChange={update("department")}
                required
              >
                <option value="">Select your department</option>

                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label>
            Password

            <div className="sentinel-register-input">
              <LockKeyhole size={18} />

              <input
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={update("password")}
                placeholder="At least 8 characters"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </label>

          <label>
            Confirm password

            <div className="sentinel-register-input">
              <LockKeyhole size={18} />

              <input
                type={showPassword ? "text" : "password"}
                value={form.confirmPassword}
                onChange={update("confirmPassword")}
                placeholder="Re-enter your password"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </div>
          </label>

          <button
            type="submit"
            className="sentinel-register-submit"
            disabled={loading}
          >
            {loading ? (
              "Submitting..."
            ) : (
              <>
                <GraduationCap size={19} />
                Submit registration
              </>
            )}
          </button>
        </form>

        <div className="sentinel-register-note">
          <ShieldCheck size={18} />

          <p>
            Your account remains inactive until an administrator
            reviews and approves your registration.
          </p>
        </div>

        <p className="sentinel-register-footer">
          Already registered?{" "}
          <Link to="/student-login">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}