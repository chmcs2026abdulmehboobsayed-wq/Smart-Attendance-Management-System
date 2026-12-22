const User = require("../models/User");
const validatePassword = require("../utils/passwordValidator");
const sendNotification = require("../utils/notificationService");

const ALLOWED_YEARS = ["FY", "SY", "TY", "FINAL"];

const ALLOWED_DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Computer Engineering",
  "Artificial Intelligence & Data Science",
  "Artificial Intelligence & Machine Learning",
  "Data Science",
  "Electronics & Telecommunication",
  "Electronics Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Chemical Engineering",
  "B.Com",
  "B.A.",
  "B.Sc.",
  "BMS",
  "BBA",
];

const registerStudent = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const studentId = String(req.body.studentId || "").trim();
    const academicYear = String(req.body.academicYear || "").trim();
    const department = String(req.body.department || "").trim();
    const password = req.body.password;

    if (
      !name ||
      !email ||
      !studentId ||
      !academicYear ||
      !department ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields.",
      });
    }

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must contain 2 to 100 characters.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (studentId.length > 40) {
      return res.status(400).json({
        success: false,
        message: "Student ID is too long.",
      });
    }

    if (!ALLOWED_YEARS.includes(academicYear)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid academic year.",
      });
    }

    if (!ALLOWED_DEPARTMENTS.includes(department)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid department.",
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
      academicYear,
      department,
      password,
      role: "student",
      isActive: false,
      registrationStatus: "pending",
    });

    // Notify all active administrators.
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
      message:
        "Registration submitted successfully. Your account is pending admin approval.",

      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        academicYear: student.academicYear,
        department: student.department,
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