import { useLocation } from "react-router-dom";
import { CheckCircle, Clock } from "lucide-react";

import LoginForm from "../../components/auth/LoginForm";

export default function StudentLogin() {
  const location = useLocation();

  const registrationSubmitted =
    location.state?.registrationSubmitted === true;

  return (
    <>
      {registrationSubmitted && (
        <div
          style={{
            maxWidth: "520px",
            margin: "20px auto",
            padding: "18px",
            borderRadius: "12px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", gap: "12px" }}>
            <CheckCircle size={24} />

            <div>
              <strong>Registration Submitted Successfully!</strong>

              <p style={{ margin: "8px 0" }}>
                Your account is currently pending admin approval.
                You will be able to log in once the administrator
                approves your registration.
              </p>

              <p style={{ margin: 0 }}>
                <Clock
                  size={16}
                  style={{
                    verticalAlign: "middle",
                    marginRight: "5px",
                  }}
                />
                Current Status: Pending Approval
              </p>
            </div>
          </div>
        </div>
      )}

      <LoginForm
        role="student"
        title="Student Login"
        description="Access your attendance and learning dashboard."
        redirectPath="/student/dashboard"
      />
    </>
  );
}