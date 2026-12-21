import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  UserRound,
  Mail,
  Hash,
  GraduationCap,
  Save,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import API from "../../services/api";

export default function StudentProfile() {
  const [profile, setProfile] = useState({});
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadProfile = async () => {
    setLoading(true);

    try {
      const [profileRes, classRes] = await Promise.all([
        API.get("/student/profile"),
        API.get("/student/classes"),
      ]);

      const student =
        profileRes.data?.student ||
        profileRes.data?.profile ||
        profileRes.data?.user ||
        {};

      const enrollments = classRes.data?.classes || [];

      const assignedClasses = enrollments
        .filter(
          (item) => item.status === "active" && item.classId
        )
        .map((item) => item.classId);

      setProfile(student);
      setClasses(assignedClasses);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load profile"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (e) => {
    setProfile((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!profile.name?.trim()) {
      toast.error("Name cannot be empty");
      return;
    }

    setSaving(true);

    try {
      const response = await API.put("/student/profile", {
        name: profile.name.trim(),
      });

      const updatedStudent = response.data?.student;

      if (updatedStudent) {
        setProfile((prev) => ({
          ...prev,
          ...updatedStudent,
        }));

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...JSON.parse(localStorage.getItem("user") || "{}"),
            ...updatedStudent,
          })
        );
      }

      toast.success("Profile updated successfully");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Profile update failed"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-state">Loading profile...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACCOUNT</span>
          <h1>My Profile</h1>
          <p>View your registered account information.</p>
        </div>

        <button className="btn-secondary" onClick={loadProfile}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="content-card">
        <div className="profile-details">
          <div className="user-avatar">
            <UserRound size={32} />
          </div>

          <div>
            <h2>{profile.name || "Student"}</h2>
            <p>{profile.email || "No email available"}</p>
            <span className="status-badge active">
              <ShieldCheck size={13} /> Student Account
            </span>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group">
              <label>
                <UserRound size={15} /> Full Name
              </label>

              <input
                name="name"
                value={profile.name || ""}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="form-group">
              <label>
                <Mail size={15} /> Registered Email
              </label>

              <input
                type="email"
                value={profile.email || ""}
                disabled
              />

              <small>
                Only the administrator can change your registered email.
              </small>
            </div>

            <div className="form-group">
              <label>
                <Hash size={15} /> Student ID
              </label>

              <input
                value={profile.studentId || "Not assigned"}
                disabled
              />
            </div>

            <div className="form-group">
              <label>
                <GraduationCap size={15} /> Assigned Class
              </label>

              <input
                value={
                  classes.length
                    ? classes
                        .map(
                          (item) =>
                            `${item.name || "Class"}${
                              item.section ? ` - ${item.section}` : ""
                            }`
                        )
                        .join(", ")
                    : "Not assigned"
                }
                disabled
              />
            </div>
          </div>

          <div className="modal-actions">
            <button
              className="btn-primary"
              type="submit"
              disabled={saving}
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}