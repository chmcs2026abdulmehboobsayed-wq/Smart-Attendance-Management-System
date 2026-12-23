const mongoose = require("mongoose");
const User = require("../models/User");

// Get pending student registration requests
const getRegistrationRequests = async (req, res) => {
    try {
        const requests = await User.find({
            role: "student",
            registrationStatus: "pending"
        })
            .select(
                "name email studentId academicYear department registrationStatus createdAt"
            )
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: requests.length,
            requests
        });

    } catch (error) {
        console.error("Get Registration Requests Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load registration requests."
        });
    }
};


// Approve student registration
const approveRegistration = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        const student = await User.findOne({
            _id: id,
            role: "student"
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        if (student.registrationStatus === "approved") {
            return res.status(400).json({
                success: false,
                message: "Student is already approved."
            });
        }

        student.registrationStatus = "approved";
        student.isActive = true;

        await student.save();

        return res.status(200).json({
            success: true,
            message: "Student registration approved successfully.",
            student: {
                _id: student._id,
                name: student.name,
                email: student.email,
                studentId: student.studentId,
                registrationStatus: student.registrationStatus,
                isActive: student.isActive
            }
        });

    } catch (error) {
        console.error("Approve Registration Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to approve student registration."
        });
    }
};


// Reject student registration
const rejectRegistration = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        const student = await User.findOne({
            _id: id,
            role: "student"
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        if (student.registrationStatus === "rejected") {
            return res.status(400).json({
                success: false,
                message: "Student registration is already rejected."
            });
        }

        student.registrationStatus = "rejected";
        student.isActive = false;

        await student.save();

        return res.status(200).json({
            success: true,
            message: "Student registration rejected successfully.",
            student: {
                _id: student._id,
                name: student.name,
                email: student.email,
                studentId: student.studentId,
                registrationStatus: student.registrationStatus,
                isActive: student.isActive
            }
        });

    } catch (error) {
        console.error("Reject Registration Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reject student registration."
        });
    }
};


module.exports = {
    getRegistrationRequests,
    approveRegistration,
    rejectRegistration
};