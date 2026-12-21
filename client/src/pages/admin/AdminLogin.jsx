import LoginForm from "../../components/auth/LoginForm";

export default function AdminLogin() {
  return (
    <LoginForm
      role="admin"
      title="Welcome Back"
      description="Sign in to manage your institution."
      redirectPath="/admin/dashboard"
    />
  );
}