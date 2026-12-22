const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const cloudinary = require("../config/cloudinary");
const generateToken = require("../utils/generateToken");

const uploadProfileImage = (file) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: "image",
                folder: "smart-attendance/profiles",
                allowed_formats: ["jpg", "jpeg", "png", "webp"],
                transformation: [
                    {
                        width: 500,
                        height: 500,
                        crop: "fill",
                        gravity: "face"
                    }
                ]
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        stream.end(file.buffer);
    });
};

const getPublicIdFromUrl = (url) => {
    try {
        if (!url || !url.includes("cloudinary.com")) {
            return null;
        }

        const pathname = new URL(url).pathname;
        const uploadIndex = pathname.indexOf("/upload/");

        if (uploadIndex === -1) return null;

        let publicPath = pathname.substring(uploadIndex + 8);

        publicPath = publicPath.replace(/^v\d+\//, "");

        const lastDot = publicPath.lastIndexOf(".");

        if (lastDot !== -1) {
            publicPath = publicPath.substring(0, lastDot);
        }

        return publicPath || null;
    } catch {
        return null;
    }
};

// GET PROFILE
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("-password -failedLoginAttempts -lockUntil");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        let academicYear = user.academicYear;

        if (user.role === "student" && !academicYear) {
            const enrollment = await Enrollment.findOne({
                studentId: user._id,
                status: "active"
            })
                .sort({ enrolledAt: -1 })
                .populate("classId", "academicYear");

            academicYear = enrollment?.classId?.academicYear || null;
        }

        return res.status(200).json({
            success: true,
            profile: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                studentId: user.studentId,
                employeeId: user.employeeId,
                academicYear,
                department: user.department || null,
                profileImage: user.profileImage,
                isActive: user.isActive,
                registrationStatus: user.registrationStatus,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        console.error("Get profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load profile."
        });
    }
};

// UPDATE PROFILE
const updateProfile = async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Name cannot be empty."
            });
        }

        if (name.length < 2 || name.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 80 characters."
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        user.name = name;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            profile: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                studentId: user.studentId,
                employeeId: user.employeeId,
                academicYear: user.academicYear,
                department: user.department,
                profileImage: user.profileImage
            }
        });

    } catch (error) {
        console.error("Update profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update profile."
        });
    }
};

// UPLOAD PROFILE PHOTO
const updateProfilePhoto = async (req, res) => {
    let uploadedPublicId = null;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a profile photo."
            });
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(req.file.mimetype)) {
            return res.status(400).json({
                success: false,
                message: "Only JPG, PNG and WEBP images are allowed."
            });
        }

        if (req.file.size > 5 * 1024 * 1024) {
            return res.status(400).json({
                success: false,
                message: "Profile photo cannot exceed 5 MB."
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        const uploaded = await uploadProfileImage(req.file);

        uploadedPublicId = uploaded.public_id;

        const oldPublicId = getPublicIdFromUrl(user.profileImage);

        user.profileImage = uploaded.secure_url;

        await user.save();

        uploadedPublicId = null;

        if (oldPublicId && oldPublicId !== uploaded.public_id) {
            cloudinary.uploader.destroy(oldPublicId, {
                resource_type: "image"
            }).catch(error => {
                console.error("Old profile photo cleanup:", error.message);
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile photo updated successfully.",
            profileImage: user.profileImage
        });

    } catch (error) {
        if (uploadedPublicId) {
            cloudinary.uploader.destroy(uploadedPublicId, {
                resource_type: "image"
            }).catch(() => {});
        }

        console.error("Profile photo upload error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to upload profile photo."
        });
    }
};

// REMOVE PROFILE PHOTO
const removeProfilePhoto = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        const oldPublicId = getPublicIdFromUrl(user.profileImage);

        user.profileImage = "";

        await user.save();

        if (oldPublicId) {
            cloudinary.uploader.destroy(oldPublicId, {
                resource_type: "image"
            }).catch(error => {
                console.error("Profile photo cleanup:", error.message);
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile photo removed successfully."
        });

    } catch (error) {
        console.error("Remove profile photo error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to remove profile photo."
        });
    }
};

// CHANGE PASSWORD
const changePassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All password fields are required."
            });
        }

        if (newPassword.length < 8 || newPassword.length > 128) {
            return res.status(400).json({
                success: false,
                message: "New password must contain 8 to 128 characters."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New password and confirm password do not match."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different from current password."
            });
        }

        const user = await User.findById(req.user._id)
            .select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        const isMatch = await user.comparePassword(currentPassword);

        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        user.password = newPassword;
        user.passwordChangedAt = new Date();

        await user.save();

        // Generate a fresh JWT after password change.
        const token = generateToken(user._id);

        return res.status(200).json({
            success: true,
            message: "Password changed successfully.",
            token
        });

    } catch (error) {
        console.error("Change password error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to change password."
        });
    }
};

module.exports = {
    getProfile,
    updateProfile,
    updateProfilePhoto,
    removeProfilePhoto,
    changePassword
};