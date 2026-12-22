import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

import {
  UserRound,
  Mail,
  Hash,
  GraduationCap,
  Save,
  RefreshCw,
  ShieldCheck,
  Camera,
  Trash2,
  LockKeyhole,
  Eye,
  EyeOff,
  Building2,
} from "lucide-react";

import API from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function StudentProfile() {
  const fileInputRef = useRef(null);

  const { updateSessionToken, logout } = useAuth();

  const [profile, setProfile] = useState({});
  const [classes, setClasses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [photoPreview, setPhotoPreview] = useState("");
  const [photoVersion, setPhotoVersion] = useState(Date.now());

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState(false);

  const loadProfile = async () => {
    try {
      setLoading(true);

      const [profileRes, classRes] = await Promise.all([
        API.get("/profile"),
        API.get("/student/classes"),
      ]);

      const student = profileRes.data?.profile || {};
      const enrollments = classRes.data?.classes || [];

      const assignedClasses = enrollments
        .filter(
          (item) => item.status === "active" && item.classId
        )
        .map((item) => item.classId);

      setProfile(student);
      setClasses(assignedClasses);
      setPhotoVersion(Date.now());

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...JSON.parse(localStorage.getItem("user") || "{}"),
          ...student,
        })
      );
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

    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();

    if (!profile.name?.trim()) {
      toast.error("Name cannot be empty");
      return;
    }

    try {
      setSaving(true);

      const response = await API.put("/profile", {
        name: profile.name.trim(),
      });

      const updatedStudent = response.data?.profile;

      if (updatedStudent) {
        setProfile((prev) => ({
          ...prev,
          ...updatedStudent,
        }));

        const storage = [localStorage, sessionStorage].find(
          (item) =>
            item.getItem("token") ||
            item.getItem("adminToken") ||
            item.getItem("accessToken")
        ) || localStorage;

        storage.setItem(
          "user",
          JSON.stringify({
            ...JSON.parse(storage.getItem("user") || "{}"),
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

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size cannot exceed 5 MB.");
      e.target.value = "";
      return;
    }

    const preview = URL.createObjectURL(file);

    setPhotoPreview(preview);

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("photo", file);

      const response = await API.post("/profile/photo", formData);

      const profileImage =
        response.data?.profileImage ||
        response.data?.profile?.profileImage;

      if (!profileImage) {
        throw new Error("Uploaded photo URL was not received.");
      }

      setProfile((prev) => ({
        ...prev,
        profileImage,
      }));

      setPhotoVersion(Date.now());

      const storage = [localStorage, sessionStorage].find(
        (item) =>
          item.getItem("token") ||
          item.getItem("adminToken") ||
          item.getItem("accessToken")
      ) || localStorage;

      storage.setItem(
        "user",
        JSON.stringify({
          ...JSON.parse(storage.getItem("user") || "{}"),
          profileImage,
        })
      );

      setPhotoPreview("");

      URL.revokeObjectURL(preview);

      toast.success("Profile photo updated successfully");
    } catch (error) {
      setPhotoPreview("");
      URL.revokeObjectURL(preview);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Photo upload failed"
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    try {
      setUploading(true);

      await API.delete("/profile/photo");

      setProfile((prev) => ({
        ...prev,
        profileImage: "",
      }));

      setPhotoPreview("");
      setPhotoVersion(Date.now());

      const storage = [localStorage, sessionStorage].find(
        (item) =>
          item.getItem("token") ||
          item.getItem("adminToken") ||
          item.getItem("accessToken")
      ) || localStorage;

      storage.setItem(
        "user",
        JSON.stringify({
          ...JSON.parse(storage.getItem("user") || "{}"),
          profileImage: "",
        })
      );

      toast.success("Profile photo removed successfully");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to remove photo"
      );
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (
      !passwords.currentPassword ||
      !passwords.newPassword ||
      !passwords.confirmPassword
    ) {
      toast.error("Please fill all password fields");
      return;
    }

    if (passwords.newPassword.length < 8) {
      toast.error("Password must contain at least 8 characters");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setChangingPassword(true);

      const response = await API.patch(
        "/profile/password",
        passwords
      );

      const newToken = response.data?.token;

      if (!newToken) {
        toast.error(
          "Password changed successfully. Please login again."
        );

        logout(true, false);
        return;
      }

      const sessionUpdated = updateSessionToken(newToken);

      if (!sessionUpdated) {
        toast.error(
          "Password changed successfully. Please login again."
        );

        logout(true, false);
        return;
      }

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      toast.success("Password changed successfully.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Password change failed"
      );
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return <div className="loading-state">Loading profile...</div>;
  }

  const image = photoPreview || profile.profileImage;

  const displayImage =
    image && !photoPreview
      ? `${image}${image.includes("?") ? "&" : "?"}v=${photoVersion}`
      : image;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACCOUNT</span>
          <h1>My Profile</h1>
          <p>Manage your student account information.</p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadProfile}
          type="button"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="content-card">
        <div className="profile-details">
          <div
            className="user-avatar"
            style={{
              width: "52px",
              height: "52px",
              flexShrink: 0,
            }}
          >
            {displayImage ? (
              <img
                key={displayImage}
                src={displayImage}
                alt="Student Profile"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  borderRadius: "50%",
                }}
              />
            ) : (
              <UserRound size={32} />
            )}
          </div>

          <div>
            <h2>{profile.name || "Student"}</h2>
            <p>{profile.email || "No email available"}</p>

            <span className="status-badge active">
              <ShieldCheck size={13} />
              Student Account
            </span>
          </div>
        </div>

        <div className="modal-actions">
          <button
            className="btn-secondary"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Camera size={16} />
            {uploading ? "Uploading..." : "Change Photo"}
          </button>

          {profile.profileImage && (
            <button
              className="btn-secondary"
              type="button"
              onClick={handleRemovePhoto}
              disabled={uploading}
            >
              <Trash2 size={16} />
              Remove Photo
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handlePhotoSelect}
          />
        </div>

        <hr />

        <h3>Personal Information</h3>

        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group">
              <label>
                <UserRound size={15} /> Full Name
              </label>

              <input
                value={profile.name || ""}
                onChange={(e) =>
                  setProfile((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                }
                minLength={2}
                maxLength={80}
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
                <GraduationCap size={15} /> Academic Year
              </label>

              <input
                value={profile.academicYear || "Not assigned"}
                disabled
              />
            </div>

            <div className="form-group">
              <label>
                <Building2 size={15} /> Department
              </label>

              <input
                value={profile.department || "Not assigned"}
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

      <div className="content-card" style={{ marginTop: 20 }}>
        <h3>
          <ShieldCheck size={18} /> Account Information
        </h3>

        <div className="form-grid">
          <div className="form-group">
            <label>Account Status</label>

            <input
              value={profile.isActive ? "Active" : "Inactive"}
              disabled
            />
          </div>

          <div className="form-group">
            <label>Registration Status</label>

            <input
              value={profile.registrationStatus || "Not available"}
              disabled
            />
          </div>
        </div>
      </div>

      <div className="content-card" style={{ marginTop: 20 }}>
        <h3>
          <LockKeyhole size={18} /> Change Password
        </h3>

        <form onSubmit={handlePasswordChange}>
          <div className="form-grid">
            {[
              ["currentPassword", "Current Password"],
              ["newPassword", "New Password"],
              ["confirmPassword", "Confirm New Password"],
            ].map(([field, label]) => (
              <div className="form-group" key={field}>
                <label>{label}</label>

                <div style={{ position: "relative" }}>
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={passwords[field]}
                    onChange={(e) =>
                      setPasswords((prev) => ({
                        ...prev,
                        [field]: e.target.value,
                      }))
                    }
                    autoComplete="new-password"
                    required
                    style={{ paddingRight: 42 }}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((prev) => !prev)
                    }
                    style={{
                      position: "absolute",
                      right: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                    }}
                  >
                    {showPasswords ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="modal-actions">
            <button
              className="btn-primary"
              type="submit"
              disabled={changingPassword}
            >
              <LockKeyhole size={16} />
              {changingPassword
                ? "Changing..."
                : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}