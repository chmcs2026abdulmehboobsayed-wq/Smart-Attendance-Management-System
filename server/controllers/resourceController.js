const mongoose = require("mongoose");

const ClassroomResource = require("../models/ClassroomResource");
const Subject = require("../models/Subject");
const Enrollment = require("../models/Enrollment");
const TeacherAssignment = require("../models/TeacherAssignment");
const cloudinary = require("../config/cloudinary");
const sendNotification = require("../utils/notificationService");

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const allowedFiles = {
    ".pdf": "application/pdf",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain"
};

const getExtension = (name) => {
    const index = String(name || "").lastIndexOf(".");
    return index >= 0 ? String(name).slice(index).toLowerCase() : "";
};

const validateFile = (file) => {
    if (!file) return "Please select a file.";

    const extension = getExtension(file.originalname);
    const expectedMime = allowedFiles[extension];

    if (!expectedMime || file.mimetype !== expectedMime) {
        return "Only valid PDF, PPT, PPTX, DOC, DOCX and TXT files are allowed.";
    }

    if (file.size > MAX_FILE_SIZE) {
        return "File size cannot exceed 10 MB.";
    }

    return null;
};

const uploadToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: "raw",
                folder: "smart-attendance/resources",
                use_filename: false,
                unique_filename: true
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        stream.end(file.buffer);
    });
};

const checkSubjectAccess = async (subjectId, user) => {
    const subject = await Subject.findOne({
        _id: subjectId,
        isActive: true
    });

    if (!subject) {
        return {
            allowed: false,
            subject: null
        };
    }

    if (user.role === "admin") {
        return {
            allowed: true,
            subject
        };
    }

    const assignment = await TeacherAssignment.findOne({
        teacherId: user._id,
        subjectId: subject._id,
        isActive: true
    });

    const legacyAssignment =
        subject.teacherId &&
        String(subject.teacherId) === String(user._id);

    return {
        allowed: Boolean(assignment || legacyAssignment),
        subject
    };
};

const notifyStudents = async (req, subject, resource) => {
    try {
        const enrollments = await Enrollment.find({
            classId: subject.classId,
            status: "active"
        }).select("studentId");

        const uniqueStudents = [
            ...new Set(
                enrollments.map(item => String(item.studentId))
            )
        ];

        const io = req.app.get("io");

        await Promise.allSettled(
            uniqueStudents.map(studentId =>
                sendNotification(
                    io,
                    studentId,
                    "New Study Material",
                    `${resource.title} has been shared for ${subject.name}.`,
                    "resource",
                    resource._id
                )
            )
        );
    } catch (error) {
        console.error("Resource notification error:", error.message);
    }
};

// UPLOAD RESOURCE
const uploadResource = async (req, res) => {
    let uploadedPublicId = null;

    try {
        const title = String(req.body.title || "").trim();
        const description = String(req.body.description || "").trim();
        const { subjectId } = req.body;

        if (!title || !subjectId || !req.file) {
            return res.status(400).json({
                success: false,
                message: "Title, subject and file are required."
            });
        }

        if (title.length > 120 || description.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Title or description is too long."
            });
        }

        if (!mongoose.isValidObjectId(subjectId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subject ID."
            });
        }

        const fileError = validateFile(req.file);

        if (fileError) {
            return res.status(400).json({
                success: false,
                message: fileError
            });
        }

        const access = await checkSubjectAccess(subjectId, req.user);

        if (!access.subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        if (!access.allowed) {
            return res.status(403).json({
                success: false,
                message: "You are not assigned to this subject."
            });
        }

        const uploaded = await uploadToCloudinary(req.file);
        uploadedPublicId = uploaded.public_id;

        const resource = await ClassroomResource.create({
            title,
            description,
            subjectId: access.subject._id,
            classId: access.subject.classId,
            uploadedBy: req.user._id,
            fileUrl: uploaded.secure_url,
            publicId: uploaded.public_id,
            fileName: req.file.originalname,
            fileType: req.file.mimetype,
            isActive: true
        });

        await notifyStudents(req, access.subject, resource);

        return res.status(201).json({
            success: true,
            message: "Study material uploaded successfully.",
            resource
        });

    } catch (error) {
        if (uploadedPublicId) {
            try {
                await cloudinary.uploader.destroy(uploadedPublicId, {
                    resource_type: "raw"
                });
            } catch (cleanupError) {
                console.error("Cloudinary cleanup:", cleanupError.message);
            }
        }

        console.error("Upload resource error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to upload study material."
        });
    }
};

// GET RESOURCES
const getResources = async (req, res) => {
    try {
        const {
            subjectId,
            classId,
            search
        } = req.query;

        const filter = {
            isActive: true
        };

        if (subjectId) {
            if (!mongoose.isValidObjectId(subjectId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid subject ID."
                });
            }

            filter.subjectId = subjectId;
        }

        if (classId) {
            if (!mongoose.isValidObjectId(classId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid class ID."
                });
            }

            filter.classId = classId;
        }

        if (req.user.role === "student") {
            const enrollments = await Enrollment.find({
                studentId: req.user._id,
                status: "active"
            }).select("classId");

            const classIds = enrollments.map(item => item.classId);

            filter.classId = { $in: classIds };
        }

        if (req.user.role === "teacher") {
            const assignments = await TeacherAssignment.find({
                teacherId: req.user._id,
                isActive: true
            }).select("subjectId");

            const legacySubjects = await Subject.find({
                teacherId: req.user._id,
                isActive: true
            }).select("_id");

            const subjectIds = [
                ...assignments.map(item => String(item.subjectId)),
                ...legacySubjects.map(item => String(item._id))
            ];

            filter.$or = [
                { uploadedBy: req.user._id },
                { subjectId: { $in: subjectIds } }
            ];
        }

        if (search) {
            const escaped = String(search)
                .trim()
                .slice(0, 100)
                .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            filter.$and = [{
                $or: [
                    { title: { $regex: escaped, $options: "i" } },
                    { description: { $regex: escaped, $options: "i" } },
                    { fileName: { $regex: escaped, $options: "i" } }
                ]
            }];
        }

        const resources = await ClassroomResource.find(filter)
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .populate("uploadedBy", "name")
            .sort({ createdAt: -1 })
            .limit(200);

        return res.status(200).json({
            success: true,
            count: resources.length,
            resources
        });

    } catch (error) {
        console.error("Get resources error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load study materials."
        });
    }
};

// EDIT RESOURCE
const updateResource = async (req, res) => {
    let newPublicId = null;

    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID."
            });
        }

        const resource = await ClassroomResource.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!resource) {
            return res.status(404).json({
                success: false,
                message: "Resource not found."
            });
        }

        if (
            req.user.role === "teacher" &&
            String(resource.uploadedBy) !== String(req.user._id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot edit this resource."
            });
        }

        const title = String(req.body.title || "").trim();
        const description = String(req.body.description || "").trim();

        if (!title) {
            return res.status(400).json({
                success: false,
                message: "Resource title is required."
            });
        }

        if (title.length > 120 || description.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Title or description is too long."
            });
        }

        let subject = await Subject.findById(resource.subjectId);

        if (req.body.subjectId) {
            if (!mongoose.isValidObjectId(req.body.subjectId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid subject ID."
                });
            }

            const access = await checkSubjectAccess(
                req.body.subjectId,
                req.user
            );

            if (!access.allowed || !access.subject) {
                return res.status(403).json({
                    success: false,
                    message: "You cannot move this material to that subject."
                });
            }

            subject = access.subject;
            resource.subjectId = subject._id;
            resource.classId = subject.classId;
        }

        resource.title = title;
        resource.description = description;

        if (req.file) {
            const fileError = validateFile(req.file);

            if (fileError) {
                return res.status(400).json({
                    success: false,
                    message: fileError
                });
            }

            const uploaded = await uploadToCloudinary(req.file);
            newPublicId = uploaded.public_id;

            const oldPublicId = resource.publicId;

            resource.fileUrl = uploaded.secure_url;
            resource.publicId = uploaded.public_id;
            resource.fileName = req.file.originalname;
            resource.fileType = req.file.mimetype;

            await resource.save();

            if (oldPublicId) {
                cloudinary.uploader.destroy(oldPublicId, {
                    resource_type: "raw"
                }).catch(error => {
                    console.error("Old file cleanup:", error.message);
                });
            }

            newPublicId = null;

        } else {
            await resource.save();
        }

        return res.status(200).json({
            success: true,
            message: "Study material updated successfully.",
            resource
        });

    } catch (error) {
        if (newPublicId) {
            cloudinary.uploader.destroy(newPublicId, {
                resource_type: "raw"
            }).catch(() => {});
        }

        console.error("Update resource error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update study material."
        });
    }
};

// DELETE RESOURCE
const deleteResource = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID."
            });
        }

        const resource = await ClassroomResource.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!resource) {
            return res.status(404).json({
                success: false,
                message: "Resource not found."
            });
        }

        if (
            req.user.role === "teacher" &&
            String(resource.uploadedBy) !== String(req.user._id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this resource."
            });
        }

        resource.isActive = false;
        await resource.save();

        if (resource.publicId) {
            cloudinary.uploader.destroy(resource.publicId, {
                resource_type: "raw"
            }).catch(error => {
                console.error("Cloudinary delete error:", error.message);
            });
        }

        return res.status(200).json({
            success: true,
            message: "Study material deleted successfully."
        });

    } catch (error) {
        console.error("Delete resource error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete study material."
        });
    }
};

module.exports = {
    uploadResource,
    getResources,
    updateResource,
    deleteResource
};