const express = require("express");

const {
  requestPasswordReset,
  resetPassword,
} = require("../controllers/passwordResetController");

const { login, getMe } = require("../controllers/authController");
const { registerStudent } = require("../controllers/studentRegistrationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register/student", registerStudent);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/forgot-password", requestPasswordReset);
router.post("/reset-password", resetPassword);

module.exports = router;