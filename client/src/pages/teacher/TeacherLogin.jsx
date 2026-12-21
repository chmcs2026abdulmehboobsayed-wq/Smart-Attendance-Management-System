import LoginForm from "../../components/auth/LoginForm";

export default function TeacherLogin() {
  return (
    <LoginForm
      role="teacher"
      title="Teacher Login"
      description="Access your classroom and attendance workspace."
      redirectPath="/teacher/dashboard"
    />
  );
}