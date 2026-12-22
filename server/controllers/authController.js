const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000;

const login = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = req.body.password;

    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.lockUntil.getTime() - Date.now()) / 60000
      );

      return res.status(423).json({
        success: false,
        message: `Account temporarily locked. Try again in ${remainingMinutes} minute(s).`,
      });
    }

    if (user.lockUntil && user.lockUntil <= new Date()) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
    }

    const passwordMatches = await user.comparePassword(password);

    if (!passwordMatches) {
      user.failedLoginAttempts += 1;

      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_TIME);
      }

      await user.save();

      if (user.lockUntil) {
        return res.status(423).json({
          success: false,
          message: "Too many failed attempts. Account locked for 15 minutes.",
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isActive) {
      if (user.role === "student" && user.registrationStatus === "pending") {
        return res.status(403).json({
          success: false,
          message: "Your registration is pending admin approval.",
        });
      }

      if (user.role === "student" && user.registrationStatus === "rejected") {
        return res.status(403).json({
          success: false,
          message: user.rejectionReason
            ? `Your registration was rejected. Reason: ${user.rejectionReason}`
            : "Your registration was rejected. Please contact the administrator.",
        });
      }

      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Contact administrator.",
      });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        employeeId: user.employeeId,
        academicYear: user.academicYear,
        department: user.department,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
};

const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,

    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      studentId: req.user.studentId,
      employeeId: req.user.employeeId,
      academicYear: req.user.academicYear,
      department: req.user.department,
      profileImage: req.user.profileImage,
    },
  });
};

module.exports = {
  login,
  getMe,
};