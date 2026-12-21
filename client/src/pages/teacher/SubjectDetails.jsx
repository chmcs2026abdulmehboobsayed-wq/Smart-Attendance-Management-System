import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BookOpen,
  Hash,
  Users,
  GraduationCap,
  FileText,
  RefreshCw,
} from "lucide-react";
import API from "../../services/api";

export default function SubjectDetails() {
  const { subjectId, id } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);

  const currentId = subjectId || id;

  const loadSubject = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/teacher/subjects/${currentId}`);
      setSubject(res.data?.data || res.data?.subject || res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load subject");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentId) loadSubject();
  }, [currentId]);

  if (loading) {
    return <div className="loading-state">Loading subject...</div>;
  }

  if (!subject) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <BookOpen size={36} />
          <h3>Subject not found</h3>
          <button className="btn-secondary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const subjectName = subject.name || subject.subjectName || "Subject";
  const subjectCode = subject.code || subject.subjectCode || "—";
  const classes = Array.isArray(subject.classes)
    ? subject.classes
    : subject.class
    ? [subject.class]
    : [];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">SUBJECT WORKSPACE</span>
          <h1>Subject Details</h1>
          <p>Review subject information and associated classes.</p>
        </div>

        <div className="toolbar-actions">
          <button className="btn-secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back
          </button>
          <button className="btn-secondary" onClick={loadSubject}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      <div className="content-card">
        <div className="entity-card-top">
          <div className="entity-icon">
            <BookOpen size={28} />
          </div>
          <div>
            <span className="page-eyebrow">SUBJECT</span>
            <h2>{subjectName}</h2>
            <p>Code: {subjectCode}</p>
          </div>
        </div>

        <div className="entity-grid">
          <div className="entity-card">
            <div className="entity-icon"><Hash /></div>
            <h3>Subject Code</h3>
            <p>{subjectCode}</p>
          </div>

          <div className="entity-card">
            <div className="entity-icon"><Users /></div>
            <h3>Students</h3>
            <p>
              {subject.studentCount ??
                subject.students?.length ??
                "Not available"}
            </p>
          </div>

          <div className="entity-card">
            <div className="entity-icon"><GraduationCap /></div>
            <h3>Classes</h3>
            <p>{classes.length || "Not available"}</p>
          </div>
        </div>

        <div className="content-card">
          <h3><FileText size={18} /> Description</h3>
          <p>{subject.description || "No description available."}</p>
        </div>

        {classes.length > 0 && (
          <div className="content-card">
            <h3>Associated Classes</h3>
            <div className="entity-grid">
              {classes.map((item, index) => (
                <div className="entity-card" key={item._id || item.id || index}>
                  <div className="entity-icon"><GraduationCap /></div>
                  <h3>{item.name || item.className || "Class"}</h3>
                  <p>Section: {item.section || "—"}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}