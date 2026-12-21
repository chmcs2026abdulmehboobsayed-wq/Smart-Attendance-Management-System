import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  UserRound,
  Mail,
  Phone,
  Save,
  RefreshCw,
} from "lucide-react";
import API from "../../services/api";

export default function Profile() {
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await API.get("/auth/me");
      const data = res.data?.user || res.data?.data?.user || res.data?.data || res.data;
      setProfile(data || {});
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const updateProfile = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const role = String(profile.role || "").toLowerCase();
      const endpoint =
        role === "teacher"
          ? "/teacher/profile"
          : "/student/profile";

      await API.put(endpoint, {
        name: profile.name || "",
        phone: profile.phone || "",
      });

      toast.success("Profile updated successfully");
      loadProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update profile");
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
          <span className="page-eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>Manage your account information.</p>
        </div>

        <button className="btn-secondary" onClick={loadProfile}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="content-card">
        <div className="profile-details">
          <div className="user-avatar">
            <UserRound size={30} />
          </div>
          <div>
            <h2>{profile.name || "User"}</h2>
            <p>{profile.email || "No email available"}</p>
          </div>
        </div>

        <form onSubmit={updateProfile}>
          <div className="form-grid">
            <div className="form-group">
              <label><UserRound size={15} /> Full Name</label>
              <input
                value={profile.name || ""}
                onChange={(e) =>
                  setProfile({ ...profile, name: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label><Mail size={15} /> Email</label>
              <input value={profile.email || ""} disabled />
            </div>

            <div className="form-group">
              <label><Phone size={15} /> Phone</label>
              <input
                value={profile.phone || ""}
                onChange={(e) =>
                  setProfile({ ...profile, phone: e.target.value })
                }
              />
            </div>
          </div>

          <div className="modal-actions">
            <button className="btn-primary" type="submit" disabled={saving}>
              <Save size={16} />
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}