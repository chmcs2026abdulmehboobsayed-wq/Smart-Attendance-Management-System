const User = require("../models/User");

const getRegistrationRequests = async (req, res) => {
  try {
    const requests = await User.find({
      role: "student",
      registrationStatus: "pending",
    })
      .select("name email studentId registrationStatus createdAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Registration request fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load registration requests.",
    });
  }
};

const approveRegistration = async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
      registrationStatus: "pending",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Pending registration not found.",
      });
    }

    student.registrationStatus = "approved";
    student.rejectionReason = "";
    student.isActive = true;

    await student.save();

    return res.status(200).json({
      success: true,
      message: "Student registration approved successfully.",
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        isActive: student.isActive,
        registrationStatus: student.registrationStatus,
      },
    });
  } catch (error) {
    console.error("Registration approval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to approve registration.",
    });
  }
};

const rejectRegistration = async (req, res) => {
  try {
    const reason = String(req.body.reason || "").trim();

    if (reason.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Reason must be 500 characters or fewer.",
      });
    }

    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
      registrationStatus: "pending",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Pending registration not found.",
      });
    }

    student.registrationStatus = "rejected";
    student.rejectionReason = reason;
    student.isActive = false;

    await student.save();

    return res.status(200).json({
      success: true,
      message: "Student registration rejected.",
      student: {
        id: student._id,
        registrationStatus: student.registrationStatus,
      },
    });
  } catch (error) {
    console.error("Registration rejection error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reject registration.",
    });
  }
};

module.exports = {
  getRegistrationRequests,
  approveRegistration,
  rejectRegistration,
};