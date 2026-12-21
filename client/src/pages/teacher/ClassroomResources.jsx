import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import "./ClassroomResources.css";

import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  X,
  FileText,
  ExternalLink,
  Download,
  Pencil,
} from "lucide-react";

import API from "../../services/api";

const initialForm = {
  title: "",
  description: "",
  subjectId: "",
  file: null,
};

export default function ClassroomResources() {
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(initialForm);

  const loadResources = async () => {
    try {
      setLoading(true);

      const [resourceRes, subjectRes] = await Promise.all([
        API.get("/resources"),
        API.get("/teacher/subjects"),
      ]);

      setResources(resourceRes.data?.resources || []);
      setSubjects(subjectRes.data?.subjects || []);

    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load resources."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
  };

  const openEditForm = (resource) => {
    setEditingId(resource._id);

    setForm({
      title: resource.title || "",
      description: resource.description || "",
      subjectId: resource.subjectId?._id || "",
      file: null,
    });

    setShowForm(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.subjectId) {
      toast.error("Title and subject are required.");
      return;
    }

    if (!editingId && !form.file) {
      toast.error("Please select a file.");
      return;
    }

    if (form.file) {
      const allowed = /\.(pdf|ppt|pptx|doc|docx|txt)$/i;

      if (!allowed.test(form.file.name)) {
        toast.error("Unsupported file format.");
        return;
      }

      if (form.file.size > 10 * 1024 * 1024) {
        toast.error("File size must be below 10 MB.");
        return;
      }
    }

    const formData = new FormData();

    formData.append("title", form.title.trim());
    formData.append("description", form.description.trim());
    formData.append("subjectId", form.subjectId);

    if (form.file) {
      formData.append("file", form.file);
    }

    setSubmitting(true);

    try {
      if (editingId) {
        await API.patch(`/resources/${editingId}`, formData);
        toast.success("Study material updated.");
      } else {
        await API.post("/resources", formData);
        toast.success("Study material uploaded.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);

      await loadResources();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to save study material."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const deleteResource = async (id) => {
    if (!window.confirm("Are you sure you want to delete this material?")) {
      return;
    }

    try {
      await API.delete(`/resources/${id}`);

      setResources(previous =>
        previous.filter(item => item._id !== id)
      );

      toast.success("Study material deleted.");

    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to delete material."
      );
    }
  };

  const filteredResources = useMemo(() => {
    const value = search.toLowerCase();

    return resources.filter(resource => {
      const subject = resource.subjectId?.name || "";

      return (
        `${resource.title} ${resource.description} ${resource.fileName} ${subject}`
          .toLowerCase()
          .includes(value)
      );
    });
  }, [resources, search]);

  return (
    <div className="page-container">

      <div className="page-header">
        <div>
          <span className="page-eyebrow">LEARNING MATERIAL</span>
          <h1>Classroom Resources</h1>
          <p>
            Upload, organize and manage study material for your students.
          </p>
        </div>

        <div className="toolbar-actions">
          <button
            className="btn-secondary"
            onClick={loadResources}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button className="btn-primary" onClick={openCreateForm}>
            <Plus size={16} />
            Upload Resource
          </button>
        </div>
      </div>

      <div className="content-card">

        <div className="card-toolbar">
          <h2>Available Resources ({resources.length})</h2>

          <div className="search-box">
            <Search size={16} />

            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search title, subject or file..."
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading resources...
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={36} />
            <h3>No resources found</h3>
            <p>Upload study material to share with students.</p>
          </div>
        ) : (
          <div className="entity-grid">

            {filteredResources.map(resource => (
              <div className="entity-card" key={resource._id}>

                <div className="entity-card-top">
                  <div className="entity-icon">
                    <FileText size={22} />
                  </div>

                  <div className="toolbar-actions">
                    <button
                      className="btn-icon"
                      title="Edit resource"
                      onClick={() => openEditForm(resource)}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      className="btn-icon danger-action"
                      title="Delete resource"
                      onClick={() => deleteResource(resource._id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <h3>{resource.title}</h3>

                <p>
                  {resource.description || "No description available."}
                </p>

                <div className="entity-card-meta">
                  <BookOpen size={15} />
                  <span>
                    {resource.subjectId?.name || "Subject"}
                  </span>
                </div>

                <div className="entity-card-meta">
                  <FileText size={15} />
                  <span>{resource.fileName}</span>
                </div>

                {resource.fileUrl && (
                  <a
                    className="btn-primary entity-card-button"
                    href={resource.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download size={15} />
                    Open / Download
                    <ExternalLink size={14} />
                  </a>
                )}

              </div>
            ))}

          </div>
        )}
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={event => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div className="modal-card">

            <div className="modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Study Material" : "Upload Study Material"}
                </h2>

                <p>Supported formats: PDF, PPT, DOC and TXT. Maximum 10 MB.</p>
              </div>

              <button
                className="btn-icon"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="form-group">
                <label>Resource Title *</label>

                <input
                  value={form.title}
                  maxLength={120}
                  onChange={event =>
                    setForm({
                      ...form,
                      title: event.target.value,
                    })
                  }
                  placeholder="Enter resource title"
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>

                <textarea
                  rows="3"
                  maxLength={1000}
                  value={form.description}
                  onChange={event =>
                    setForm({
                      ...form,
                      description: event.target.value,
                    })
                  }
                  placeholder="Describe this resource..."
                />
              </div>

              <div className="form-group">
                <label>Related Subject *</label>

                <select
                  value={form.subjectId}
                  onChange={event =>
                    setForm({
                      ...form,
                      subjectId: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select subject</option>

                  {subjects.map(subject => (
                    <option key={subject._id} value={subject._id}>
                      {subject.name}
                      {subject.code ? ` (${subject.code})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>
                  {editingId ? "Replace File (Optional)" : "Select File *"}
                </label>

                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.txt"
                  required={!editingId}
                  onChange={event =>
                    setForm({
                      ...form,
                      file: event.target.files?.[0] || null,
                    })
                  }
                />

                {form.file && (
                  <small>
                    Selected: {form.file.name}
                    {" "}({(form.file.size / (1024 * 1024)).toFixed(2)} MB)
                  </small>
                )}
              </div>

              <div className="modal-actions">

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  className="btn-primary"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Upload Resource"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}