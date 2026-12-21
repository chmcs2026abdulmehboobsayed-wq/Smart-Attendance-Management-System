import LoginForm from "../../components/auth/LoginForm";

export default function StudentLogin() {
  return (
    <LoginForm
      role="student"
      title="Student Login"
      description="Access your attendance and learning dashboard."
      redirectPath="/student/dashboard"
    />
  );
}