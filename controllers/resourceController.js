const ClassroomResource = require("../models/ClassroomResource");
const Subject = require("../models/Subject");
const Enrollment = require("../models/Enrollment");
const TeacherAssignment = require("../models/TeacherAssignment");
const cloudinary = require("../config/cloudinary");

const uploadResource = async (req, res) => {
    let uploadedPublicId = null;

    try {
        const { title, description, subjectId } = req.body;

        if (!title || !subjectId || !req.file) {
            return res.status(400).json({
                success: false,
                message: "Title, subject and file are required."
            });
        }

        const subject = await Subject.findOne({
            _id: subjectId,
            isActive: true
        });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        if (req.user.role === "teacher") {
            const assignment = await TeacherAssignment.findOne({
                teacherId: req.user._id,
                subjectId: subject._id,
                isActive: true
            });

            if (
                !assignment &&
                String(subject.teacherId) !== String(req.user._id)
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You are not assigned to this subject."
                });
            }
        }

        const allowedTypes = [
            "application/pdf",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "text/plain"
        ];

        if (!allowedTypes.includes(req.file.mimetype)) {
            return res.status(400).json({
                success: false,
                message: "Only PDF, PPT, DOC, DOCX and TXT files are allowed."
            });
        }

        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    resource_type: "raw",
                    folder: "smart-attendance/resources"
                },
                (error, result) => {
                    if (error) return reject(error);
                    resolve(result);
                }
            );

            stream.end(req.file.buffer);
        });

        uploadedPublicId = uploadResult.public_id;

        const resource = await ClassroomResource.create({
            title,
            description: description || "",
            subjectId: subject._id,
            classId: subject.classId,
            uploadedBy: req.user._id,
            fileUrl: uploadResult.secure_url,
            publicId: uploadResult.public_id,
            fileName: req.file.originalname,
            fileType: req.file.mimetype
        });

        res.status(201).json({
            success: true,
            message: "Classroom resource uploaded successfully.",
            resource
        });
    } catch (error) {
        if (uploadedPublicId) {
            try {
                await cloudinary.uploader.destroy(uploadedPublicId, {
                    resource_type: "raw"
                });
            } catch (cleanupError) {
                console.error(
                    "Cloudinary cleanup failed:",
                    cleanupError.message
                );
            }
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getResources = async (req, res) => {
    try {
        const { subjectId, classId } = req.query;

        const filter = {
            isActive: true
        };

        if (subjectId) filter.subjectId = subjectId;
        if (classId) filter.classId = classId;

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

            const subjectIds = assignments.map(item => item.subjectId);

            filter.$or = [
                { uploadedBy: req.user._id },
                { subjectId: { $in: subjectIds } }
            ];
        }

        const resources = await ClassroomResource.find(filter)
            .populate("subjectId", "name code")
            .populate("classId", "name section")
            .populate("uploadedBy", "name")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: resources.length,
            resources
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const deleteResource = async (req, res) => {
    try {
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

        await cloudinary.uploader.destroy(resource.publicId, {
            resource_type: "raw"
        });

        resource.isActive = false;
        await resource.save();

        res.status(200).json({
            success: true,
            message: "Resource deleted successfully."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    uploadResource,
    getResources,
    deleteResource
};