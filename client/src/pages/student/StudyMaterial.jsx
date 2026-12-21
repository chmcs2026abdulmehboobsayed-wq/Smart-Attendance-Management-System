import { useEffect, useMemo, useState } from "react";

import {
  BookOpen,
  Search,
  RefreshCw,
  FileText,
  Download,
  FolderOpen,
  Filter,
} from "lucide-react";


import toast from "react-hot-toast";
import API from "../../services/api";
import "./StudyMaterial.css";

export default function StudyMaterial() {
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const [loading, setLoading] = useState(true);

  const fetchResources = async () => {
    try {
      setLoading(true);

      const response = await API.get("/resources");

      const list = response.data?.resources || [];

      setResources(Array.isArray(list) ? list : []);

      const uniqueSubjects = [
        ...new Map(
          list
            .filter(item => item.subjectId?._id)
            .map(item => [
              item.subjectId._id,
              item.subjectId
            ])
        ).values()
      ];

      setSubjects(uniqueSubjects);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load study material."
      );

      setResources([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const filteredResources = useMemo(() => {
    return resources.filter(resource => {
      const subject = resource.subjectId?.name || "";

      const searchText = [
        resource.title,
        resource.description,
        resource.fileName,
        subject
      ].join(" ").toLowerCase();

      const matchesSearch = searchText.includes(
        search.toLowerCase()
      );

      const matchesSubject =
        subjectFilter === "all" ||
        resource.subjectId?._id === subjectFilter;

      return matchesSearch && matchesSubject;
    });
  }, [resources, search, subjectFilter]);

  const openResource = (resource) => {
    if (!resource.fileUrl) {
      toast.error("File link is unavailable.");
      return;
    }

    window.open(
      resource.fileUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const documentCount = resources.length;

  return (
    <div className="page-container">

      <div className="page-header">
        <div>
          <span className="page-eyebrow">LEARNING HUB</span>
          <h1>Study Material</h1>
          <p>
            Access documents and notes shared by your teachers.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={fetchResources}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <FolderOpen size={19} />
            </div>
          </div>

          <h3>{documentCount}</h3>
          <p>Available materials</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <BookOpen size={19} />
            </div>
          </div>

          <h3>{subjects.length}</h3>
          <p>Subjects covered</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <FileText size={19} />
            </div>
          </div>

          <h3>{filteredResources.length}</h3>
          <p>Matching materials</p>
        </div>

      </div>

      <div className="content-card">

        <div className="card-toolbar">

          <div>
            <h2>Resource Library</h2>

            <p className="table-subtext">
              Browse the material shared by your teachers.
            </p>
          </div>

          <div className="toolbar-actions">

            <div className="search-box">
              <Search size={16} />

              <input
                type="text"
                placeholder="Search study material..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>

            <div className="search-box">
              <Filter size={16} />

              <select
                value={subjectFilter}
                onChange={event =>
                  setSubjectFilter(event.target.value)
                }
              >
                <option value="all">All subjects</option>

                {subjects.map(subject => (
                  <option key={subject._id} value={subject._id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

          </div>

        </div>

        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner" />
            <p>Loading study material...</p>
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="empty-state">
            <FolderOpen size={34} />

            <h3>No materials found</h3>

            <p>
              {resources.length === 0
                ? "Your teachers have not shared any material yet."
                : "Try another search or subject filter."}
            </p>
          </div>
        ) : (
          <div className="entity-grid">

            {filteredResources.map(resource => (
              <article
                className="entity-card"
                key={resource._id}
              >

                <div className="entity-card-top">
                  <div className="entity-icon">
                    <FileText size={21} />
                  </div>

                  <span className="resource-type">
                    Document
                  </span>
                </div>

                <h3>{resource.title}</h3>

                <p>
                  {resource.description ||
                    "No description provided."}
                </p>

                <div className="entity-card-meta">
                  <BookOpen size={15} />

                  <span>
                    {resource.subjectId?.name || "General"}
                  </span>
                </div>

                <div className="entity-card-meta">
                  <FileText size={15} />

                  <span>
                    {resource.fileName || "Study document"}
                  </span>
                </div>

                <div className="entity-card-meta">
                  <span>
                    Uploaded:{" "}
                    {resource.createdAt
                      ? new Date(resource.createdAt).toLocaleDateString()
                      : "Recently"}
                  </span>
                </div>

                <button
                  className="btn-primary entity-card-button"
                  onClick={() => openResource(resource)}
                >
                  <Download size={15} />
                  Open / Download
                </button>

              </article>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}