import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

import {
  UserRound,
  Mail,
  Save,
  RefreshCw,
  Camera,
  Trash2,
  LockKeyhole,
  ShieldCheck,
  Building2,
  Hash,
  Eye,
  EyeOff,
} from "lucide-react";

import API from "../../services/api";

export default function Profile() {
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [photoPreview, setPhotoPreview] = useState("");

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState(false);

  const loadProfile = async () => {
    try {
      setLoading(true);

      const response = await API.get("/profile");
      const data = response.data?.profile || {};

      setProfile(data);

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...JSON.parse(localStorage.getItem("user") || "{}"),
          ...data,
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
  }, []);

  const handleNameChange = (e) => {
    setProfile((prev) => ({
      ...prev,
      name: e.target.value,
    }));
  };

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

      const updated = response.data?.profile;

      if (updated) {
        setProfile((prev) => ({
          ...prev,
          ...updated,
        }));

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...JSON.parse(localStorage.getItem("user") || "{}"),
            ...updated,
          })
        );
      }

      toast.success(
        response.data?.message || "Profile updated successfully"
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update profile"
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

      const profileImage = response.data?.profileImage;

      if (!profileImage) {
        throw new Error("Server did not return the uploaded photo.");
      }

      setProfile((prev) => ({
        ...prev,
        profileImage,
      }));

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...JSON.parse(localStorage.getItem("user") || "{}"),
          profileImage,
        })
      );

      toast.success(
        response.data?.message || "Profile photo updated"
      );

      setPhotoPreview("");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Photo upload failed"
      );

      setPhotoPreview("");
    } finally {
      URL.revokeObjectURL(preview);
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    try {
      setUploading(true);

      const response = await API.delete("/profile/photo");

      setProfile((prev) => ({
        ...prev,
        profileImage: "",
      }));

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...JSON.parse(localStorage.getItem("user") || "{}"),
          profileImage: "",
        })
      );

      toast.success(
        response.data?.message || "Profile photo removed"
      );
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

      const role = profile.role?.toLowerCase();

      const loginRoutes = {
        admin: "/admin-login",
        teacher: "/teacher-login",
        student: "/student-login",
      };

      const loginPath = loginRoutes[role] || "/";

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      toast.success(
        response.data?.message ||
        "Password changed successfully. Please log in again."
      );

      // Clear every supported token key.
      [
        "token",
        "adminToken",
        "accessToken",
      ].forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });

      localStorage.removeItem("user");

      // Allow the success notification to appear before navigation.
      window.setTimeout(() => {
        window.location.assign(loginPath);
      }, 1500);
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

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>Manage your personal and account information.</p>
        </div>

        <button
          className="btn-secondary"
          onClick={loadProfile}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="content-card">
        <div className="profile-details">
          <div className="user-avatar">
            {image ? (
              <img
                src={image}
                alt="Profile"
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
            <h2>{profile.name || "User"}</h2>
            <p>{profile.email}</p>

            <span className="status-badge active">
              <ShieldCheck size={13} />
              {profile.role?.toUpperCase()} ACCOUNT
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
                onChange={handleNameChange}
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <div className="form-group">
              <label>
                <Mail size={15} /> Registered Email
              </label>

              <input value={profile.email || ""} disabled />
            </div>

            <div className="form-group">
              <label>
                <Hash size={15} /> Account ID
              </label>

              <input
                value={
                  profile.studentId ||
                  profile.employeeId ||
                  profile.id ||
                  "Not assigned"
                }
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
          </div>

          <div className="modal-actions">
            <button
              className="btn-primary"
              type="submit"
              disabled={saving}
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Profile"}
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
            <label>Role</label>
            <input value={profile.role || ""} disabled />
          </div>

          <div className="form-group">
            <label>Account Status</label>
            <input
              value={profile.isActive ? "Active" : "Inactive"}
              disabled
            />
          </div>

          <div className="form-group">
            <label>Academic Year</label>
            <input
              value={profile.academicYear || "Not assigned"}
              disabled
            />
          </div>

          <div className="form-group">
            <label>Registration Status</label>
            <input
              value={profile.registrationStatus || "Not applicable"}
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
                    autoComplete={
                      field === "currentPassword"
                        ? "current-password"
                        : "new-password"
                    }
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
              {changingPassword ? "Changing..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}