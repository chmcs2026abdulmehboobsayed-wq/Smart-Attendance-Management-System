
const User = require("../models/User");
const validatePassword = require("../utils/passwordValidator");
const sendNotification = require("../utils/notificationService");

const registerStudent = async (req, res) => {
try {
const name = String(req.body.name || "").trim();
const email = String(req.body.email || "").trim().toLowerCase();
const studentId = String(req.body.studentId || "").trim();
const password = req.body.password;
if (!name || !email || !studentId || !password) {
  return res.status(400).json({
    success: false,
    message: "Name, email, student ID and password are required.",
  });
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  return res.status(400).json({
    success: false,
    message: "Please enter a valid email address.",
  });
}

const validation = validatePassword(password);

if (!validation.valid) {
  return res.status(400).json({
    success: false,
    message: validation.message,
  });
}

const existingUser = await User.findOne({
  $or: [{ email }, { studentId }],
});

if (existingUser) {
  return res.status(409).json({
    success: false,
    message: "Email or student ID is already registered.",
  });
}

const student = await User.create({
  name,
  email,
  studentId,
  password,
  role: "student",
  isActive: false,
  registrationStatus: "pending",
});

// Notify all active admins
try {
  const admins = await User.find({
    role: "admin",
    isActive: true,
  }).select("_id");

  const io = req.app.get("io");

  await Promise.all(
    admins.map((admin) =>
      sendNotification(
        io,
        admin._id,
        "New Student Registration",
        `${name} (${studentId}) has submitted a registration request. Please review it.`,
        "system",
        student._id
      )
    )
  );
} catch (notificationError) {
  console.error(
    "Admin registration notification error:",
    notificationError
  );
}

return res.status(201).json({
  success: true,
  message: "Registration submitted. Wait for admin approval.",
  student: {
    id: student._id,
    name: student.name,
    email: student.email,
    studentId: student.studentId,
    registrationStatus: student.registrationStatus,
  },
});
} catch (error) {
console.error("Student registration error:", error);
if (error.code === 11000) {
  return res.status(409).json({
    success: false,
    message: "Email or student ID is already registered.",
  });
}

return res.status(500).json({
  success: false,
  message: "Unable to complete registration.",
});
}
};

module.exports = { registerStudent };