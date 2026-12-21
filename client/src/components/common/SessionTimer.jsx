import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const SessionTimer = ({ startTime, status = "active" }) => {
  const calculateElapsed = () => {
    if (!startTime) return 0;

    const start = new Date(startTime).getTime();

    if (Number.isNaN(start)) return 0;

    const end = Date.now();

    return Math.max(0, Math.floor((end - start) / 1000));
  };

  const [elapsed, setElapsed] = useState(calculateElapsed);

  useEffect(() => {
    if (!startTime || status !== "active") {
      setElapsed(calculateElapsed());
      return;
    }

    setElapsed(calculateElapsed());

    const interval = setInterval(() => {
      setElapsed(calculateElapsed());
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, status]);

  const hours = Math.floor(elapsed / 3600);
  const minutes = Math.floor((elapsed % 3600) / 60);
  const seconds = elapsed % 60;

  const format = (value) => String(value).padStart(2, "0");

  return (
    <div className="session-timer">
      <div className="session-timer-icon">
        <Clock size={20} />
      </div>

      <div className="session-timer-info">
        <span className="session-timer-label">
          {status === "active" ? "SESSION RUNNING" : "SESSION DURATION"}
        </span>

        <strong className="session-timer-value">
          {format(hours)}:{format(minutes)}:{format(seconds)}
        </strong>
      </div>

      {status === "active" && (
        <span className="session-live-indicator">
          <span />
          LIVE
        </span>
      )}
    </div>
  );
};

export default SessionTimer;