import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ShieldCheck,
  RefreshCw,
  Search,
  Clock,
  Activity,
  User,
  FileText,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";

import API from "../../services/api";

export default function AuditHistory() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
  });

  const [actionSummary, setActionSummary] = useState([]);

  const [filters, setFilters] = useState({
    search: "",
    action: "",
    targetType: "",
    startDate: "",
    endDate: "",
  });

  const [appliedFilters, setAppliedFilters] = useState(filters);

  const loadLogs = async (page = 1, selectedFilters = appliedFilters) => {
    setLoading(true);

    try {
      const params = {
        page,
        limit: pagination.limit,
      };

      Object.entries(selectedFilters).forEach(([key, value]) => {
        if (value) {
          params[key] = value;
        }
      });

      const response = await API.get("/admin/audit-logs", {
        params,
      });

      setLogs(response.data?.logs || []);

      setPagination(
        response.data?.pagination || {
          total: 0,
          page: 1,
          limit: 20,
          totalPages: 0,
        }
      );

      setActionSummary(response.data?.actionSummary || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to load audit history"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(1, appliedFilters);
  }, []);

  const applyFilters = () => {
    setAppliedFilters({ ...filters });
    loadLogs(1, filters);
  };

  const resetFilters = () => {
    const emptyFilters = {
      search: "",
      action: "",
      targetType: "",
      startDate: "",
      endDate: "",
    };

    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    loadLogs(1, emptyFilters);
  };

  const getActor = (log) => {
    const actor = log.performedBy;

    if (actor && typeof actor === "object") {
      return actor.name || actor.email || "Unknown User";
    }

    return "Unknown User";
  };

  const getRole = (log) =>
    log.performedBy?.role || "User";

  const getAction = (log) =>
    String(log.action || "SYSTEM_ACTIVITY")
      .replace(/_/g, " ");

  const getDetails = (log) => {
    if (!log.details) {
      return "No additional details";
    }

    try {
      const parsed =
        typeof log.details === "string"
          ? JSON.parse(log.details)
          : log.details;

      return JSON.stringify(parsed, null, 2);
    } catch {
      return String(log.details);
    }
  };

  const getDate = (log) => {
    if (!log.createdAt) {
      return "Date unavailable";
    }

    const date = new Date(log.createdAt);

    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleString();
  };

  const correctionActivities = logs.filter((log) =>
    String(log.action || "").includes("ATTENDANCE_DISPUTE")
  ).length;

  const goToPage = (page) => {
    if (
      page < 1 ||
      page > pagination.totalPages ||
      loading
    ) {
      return;
    }

    loadLogs(page);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            SECURITY & MONITORING
          </span>

          <h1>Audit Monitoring</h1>

          <p>
            Monitor administrative and attendance-related activities.
          </p>
        </div>

        <button
          className="btn-secondary"
          onClick={() => loadLogs(pagination.page)}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <ShieldCheck size={21} />
          </div>

          <div>
            <span>Total Activities</span>
            <h2>{pagination.total}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Activity size={21} />
          </div>

          <div>
            <span>Current Page Activities</span>
            <h2>{logs.length}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <FileText size={21} />
          </div>

          <div>
            <span>Correction Activities</span>
            <h2>{correctionActivities}</h2>
          </div>
        </div>
      </div>

      <div className="content-card audit-filter-card">
        <h2>
          <Filter size={18} />
          Activity Filters
        </h2>

        <div className="audit-filter-grid">
          <label>
            Search
            <input
              type="text"
              placeholder="Search user, action or details"
              value={filters.search}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  search: e.target.value,
                })
              }
            />
          </label>

          <label>
            Action
            <input
              type="text"
              placeholder="Example: POST"
              value={filters.action}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  action: e.target.value,
                })
              }
            />
          </label>

          <label>
            Target Type
            <input
              type="text"
              placeholder="Example: students"
              value={filters.targetType}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  targetType: e.target.value,
                })
              }
            />
          </label>

          <label>
            Start Date
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  startDate: e.target.value,
                })
              }
            />
          </label>

          <label>
            End Date
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  endDate: e.target.value,
                })
              }
            />
          </label>
        </div>

        <div className="audit-filter-actions">
          <button onClick={applyFilters} disabled={loading}>
            <Search size={16} />
            Apply Filters
          </button>

          <button
            className="audit-reset-btn"
            onClick={resetFilters}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="content-card">
        <div className="card-toolbar">
          <div>
            <h2>System Activity Timeline</h2>
            <p>
              {pagination.total} recorded activities
            </p>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            Loading audit history...
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <ShieldCheck size={32} />
            <h3>No activity records found</h3>
            <p>Try changing your filters.</p>
          </div>
        ) : (
          <div className="audit-timeline">
            {logs.map((log, index) => (
              <div
                className="audit-item"
                key={log._id || index}
              >
                <div className="audit-icon">
                  <Clock size={17} />
                </div>

                <div className="audit-content">
                  <div className="audit-heading">
                    <h3>{getAction(log)}</h3>
                    <span>{getDate(log)}</span>
                  </div>

                  <div className="audit-meta">
                    <span>
                      <User size={14} />
                      {getActor(log)}
                    </span>

                    <span>
                      Role: {getRole(log)}
                    </span>

                    <span>
                      <FileText size={14} />
                      {log.targetType || "General"}
                    </span>
                  </div>

                  {log.targetId && (
                    <small className="table-subtext">
                      Target ID: {String(log.targetId)}
                    </small>
                  )}

                  <details className="audit-details">
                    <summary>View activity details</summary>
                    <pre>{getDetails(log)}</pre>
                  </details>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="audit-pagination">
          <span>
            Page {pagination.page} of{" "}
            {Math.max(1, pagination.totalPages)}
          </span>

          <div>
            <button
              onClick={() => goToPage(pagination.page - 1)}
              disabled={
                loading || !pagination.hasPreviousPage
              }
            >
              <ChevronLeft size={17} />
              Previous
            </button>

            <button
              onClick={() => goToPage(pagination.page + 1)}
              disabled={
                loading || !pagination.hasNextPage
              }
            >
              Next
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {actionSummary.length > 0 && (
        <div className="content-card">
          <h2>Most Common Activities</h2>

          <div className="audit-summary-list">
            {actionSummary.map((item) => (
              <div key={item._id}>
                <span>
                  {String(item._id).replace(/_/g, " ")}
                </span>

                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}