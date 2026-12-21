import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BookOpen,
  UserRound,
  Hash,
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
      const res = await API.get(`/student/subjects/${currentId}`);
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
    return <div className="loading-state">Loading subject details...</div>;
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

  const teacher =
    subject.teacher?.name ||
    subject.teacherName ||
    subject.assignedTeacher?.name ||
    "Not assigned";

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACADEMICS</span>
          <h1>Subject Details</h1>
          <p>View subject information and assigned faculty.</p>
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
            <span className="page-eyebrow">SUBJECT OVERVIEW</span>
            <h2>{subject.name || subject.subjectName || "Subject"}</h2>
            <p>{subject.code || subject.subjectCode || "No subject code"}</p>
          </div>
        </div>

        <div className="entity-grid">
          <div className="entity-card">
            <div className="entity-icon"><Hash size={22} /></div>
            <h3>Subject Code</h3>
            <p>{subject.code || subject.subjectCode || "—"}</p>
          </div>

          <div className="entity-card">
            <div className="entity-icon"><UserRound size={22} /></div>
            <h3>Faculty</h3>
            <p>{teacher}</p>
          </div>

          <div className="entity-card">
            <div className="entity-icon"><GraduationCap size={22} /></div>
            <h3>Class</h3>
            <p>
              {subject.class?.name ||
                subject.className ||
                subject.class?.section ||
                "—"}
            </p>
          </div>
        </div>

        <div className="content-card">
          <h3><FileText size={18} /> Description</h3>
          <p>
            {subject.description ||
              "No description has been added for this subject yet."}
          </p>
        </div>
      </div>
    </div>
  );
}