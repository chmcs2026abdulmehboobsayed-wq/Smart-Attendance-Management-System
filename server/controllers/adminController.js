const crypto = require("crypto");
const mongoose = require("mongoose");

const User = require("../models/User");
const Class = require("../models/Class");
const Subject = require("../models/Subject");
const Enrollment = require("../models/Enrollment");
const TeacherAssignment = require("../models/TeacherAssignment");

const generateUniqueId = async (field, prefix) => {
    for (let attempt = 0; attempt < 10; attempt++) {
        const value = `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const exists = await User.findOne({ [field]: value });

        if (!exists) return value;
    }

    throw new Error("Unable to generate unique ID.");
};

// CREATE TEACHER
const createTeacher = async (req, res) => {
    try {
        let { name, email, password, employeeId } = req.body;

        name = name?.trim();
        email = email?.trim().toLowerCase();

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        const existingEmail = await User.findOne({ email });

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: "Email already exists."
            });
        }

        employeeId = employeeId?.trim() ||
            await generateUniqueId("employeeId", "TCH");

        const existingId = await User.findOne({
            employeeId,
            role: "teacher"
        });

        if (existingId) {
            return res.status(409).json({
                success: false,
                message: "Employee ID already exists."
            });
        }

        const teacher = await User.create({
            name,
            email,
            password,
            employeeId,
            role: "teacher"
        });

        return res.status(201).json({
            success: true,
            message: "Teacher created successfully.",
            teacher
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Email or Employee ID already exists."
                : error.message
        });
    }
};

// CREATE STUDENT
const createStudent = async (req, res) => {
    try {
        let {
            name,
            email,
            password,
            studentId,
            academicYear,
            department
        } = req.body;

        name = name?.trim();
        email = email?.trim().toLowerCase();
        studentId = studentId?.trim();
        department = department?.trim();

        const allowedYears = ["FY", "SY", "TY", "FINAL"];

        if (
            !name ||
            !email ||
            !password ||
            !studentId ||
            !academicYear ||
            !department
        ) {
            return res.status(400).json({
                success: false,
                message: "All student details are required."
            });
        }

        if (!allowedYears.includes(academicYear)) {
            return res.status(400).json({
                success: false,
                message: "Invalid academic year."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        const existing = await User.findOne({
            $or: [{ email }, { studentId, role: "student" }]
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email or Student ID already exists."
            });
        }

        const student = await User.create({
            name,
            email,
            password,
            studentId,
            academicYear,
            department,
            role: "student"
        });

        return res.status(201).json({
            success: true,
            message: "Student created successfully.",
            student
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET TEACHERS
const getTeachers = async (req, res) => {
    try {
        const teachers = await User.find({
            role: "teacher"
        }).select("-password");

        return res.status(200).json({
            success: true,
            count: teachers.length,
            teachers
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET STUDENTS
const getStudents = async (req, res) => {
    try {
        const students = await User.find({
            role: "student"
        }).select("-password");

        return res.status(200).json({
            success: true,
            count: students.length,
            students
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE USER
const updateUser = async (req, res) => {
    try {
        const { name, email, employeeId, studentId } = req.body;

        const user = await User.findById(req.params.id);

        if (!user || user.role === "admin") {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty."
                });
            }
            user.name = name.trim();
        }

        if (email !== undefined) {
            const normalized = email.trim().toLowerCase();

            const duplicate = await User.findOne({
                email: normalized,
                _id: { $ne: user._id }
            });

            if (!normalized || duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Invalid or duplicate email."
                });
            }

            user.email = normalized;
        }

        if (user.role === "teacher" && employeeId !== undefined) {
            const normalized = employeeId.trim();

            if (!normalized) {
                return res.status(400).json({
                    success: false,
                    message: "Employee ID cannot be empty."
                });
            }

            const duplicate = await User.findOne({
                employeeId: normalized,
                role: "teacher",
                _id: { $ne: user._id }
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Employee ID already exists."
                });
            }

            user.employeeId = normalized;
        }

        if (user.role === "student" && studentId !== undefined) {
            const normalized = studentId.trim();

            const duplicate = await User.findOne({
                studentId: normalized,
                role: "student",
                _id: { $ne: user._id }
            });

            if (!normalized || duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Invalid or duplicate Student ID."
                });
            }

            user.studentId = normalized;
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "User updated successfully."
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// TOGGLE USER STATUS
const toggleUserStatus = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user || user.role === "admin") {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        user.isActive = !user.isActive;

        await user.save();

        return res.status(200).json({
            success: true,
            message: user.isActive
                ? "User activated successfully."
                : "User deactivated successfully.",
            isActive: user.isActive
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// CREATE CLASS
const createClass = async (req, res) => {
    try {
        const { name, section, academicYear } = req.body;

        if (!name?.trim() || !section?.trim() || !academicYear?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Class name, section and academic year are required."
            });
        }

        const newClass = await Class.create({
            name: name.trim(),
            section: section.trim(),
            academicYear: academicYear.trim(),
            createdBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Class created successfully.",
            class: newClass
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "This class already exists."
                : error.message
        });
    }
};

// GET CLASSES WITH STUDENT COUNTS
const getClasses = async (req, res) => {
    try {
        const classes = await Class.find()
            .populate("createdBy", "name email")
            .lean();

        const counts = await Enrollment.aggregate([
            { $match: { status: "active" } },
            {
                $group: {
                    _id: "$classId",
                    count: { $sum: 1 }
                }
            }
        ]);

        const countMap = new Map(
            counts.map(item => [String(item._id), item.count])
        );

        const result = classes.map(item => ({
            ...item,
            studentCount: countMap.get(String(item._id)) || 0
        }));

        return res.status(200).json({
            success: true,
            count: result.length,
            classes: result
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE CLASS
const updateClass = async (req, res) => {
    try {
        const { name, section, academicYear } = req.body;

        const item = await Class.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        if (name !== undefined) item.name = name.trim();
        if (section !== undefined) item.section = section.trim();
        if (academicYear !== undefined) {
            item.academicYear = academicYear.trim();
        }

        if (!item.name || !item.section || !item.academicYear) {
            return res.status(400).json({
                success: false,
                message: "All class details are required."
            });
        }

        await item.save();

        return res.status(200).json({
            success: true,
            message: "Class updated successfully.",
            class: item
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "A class with these details already exists."
                : error.message
        });
    }
};

// TOGGLE CLASS STATUS
const toggleClassStatus = async (req, res) => {
    try {
        const item = await Class.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        item.isActive = !item.isActive;
        await item.save();

        return res.status(200).json({
            success: true,
            message: item.isActive
                ? "Class activated."
                : "Class deactivated.",
            isActive: item.isActive
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// CREATE SUBJECT
const createSubject = async (req, res) => {
    try {
        const { name, classId, description } = req.body;

        if (!name?.trim() || !classId) {
            return res.status(400).json({
                success: false,
                message: "Subject name and class are required."
            });
        }

        if (!mongoose.isValidObjectId(classId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID."
            });
        }

        const classExists = await Class.findOne({
            _id: classId,
            isActive: true
        });

        if (!classExists) {
            return res.status(404).json({
                success: false,
                message: "Active class not found."
            });
        }

        const code = `SUB-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const subject = await Subject.create({
            name: name.trim(),
            code,
            classId,
            description: description?.trim() || ""
        });

        return res.status(201).json({
            success: true,
            message: "Subject created successfully.",
            subject
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.message
        });
    }
};

// GET SUBJECTS
const getSubjects = async (req, res) => {
    try {
        const subjects = await Subject.find()
            .populate("classId", "name section academicYear isActive")
            .populate("teacherId", "name email employeeId");

        return res.status(200).json({
            success: true,
            count: subjects.length,
            subjects
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE SUBJECT
const updateSubject = async (req, res) => {
    try {
        const { name, description } = req.body;

        const subject = await Subject.findById(req.params.id);

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Subject name cannot be empty."
                });
            }
            subject.name = name.trim();
        }

        if (description !== undefined) {
            subject.description = description.trim();
        }

        await subject.save();

        return res.status(200).json({
            success: true,
            message: "Subject updated successfully.",
            subject
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// TOGGLE SUBJECT STATUS
const toggleSubjectStatus = async (req, res) => {
    try {
        const subject = await Subject.findById(req.params.id);

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        subject.isActive = !subject.isActive;

        await subject.save();

        if (!subject.isActive) {
            await TeacherAssignment.updateMany(
                { subjectId: subject._id, isActive: true },
                { $set: { isActive: false } }
            );

            subject.teacherId = null;
            await subject.save();
        }

        return res.status(200).json({
            success: true,
            message: subject.isActive
                ? "Subject activated."
                : "Subject deactivated.",
            isActive: subject.isActive
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ASSIGN TEACHER
const assignTeacher = async (req, res) => {
    try {
        const { teacherId } = req.body;

        const subject = await Subject.findOne({
            _id: req.params.subjectId,
            isActive: true
        });

        const teacher = await User.findOne({
            _id: teacherId,
            role: "teacher",
            isActive: true
        });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Active subject not found."
            });
        }

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Active teacher not found."
            });
        }

        await TeacherAssignment.updateMany(
            { subjectId: subject._id, isActive: true },
            { $set: { isActive: false } }
        );

        let assignment = await TeacherAssignment.findOne({
            teacherId: teacher._id,
            subjectId: subject._id
        });

        if (assignment) {
            assignment.classId = subject.classId;
            assignment.assignedBy = req.user._id;
            assignment.isActive = true;
            assignment.assignedAt = new Date();
            await assignment.save();
        } else {
            assignment = await TeacherAssignment.create({
                teacherId: teacher._id,
                subjectId: subject._id,
                classId: subject.classId,
                assignedBy: req.user._id
            });
        }

        subject.teacherId = teacher._id;
        await subject.save();

        return res.status(200).json({
            success: true,
            message: "Teacher assigned successfully.",
            assignment
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.message
        });
    }
};

// ENROLL STUDENT
const enrollStudent = async (req, res) => {
    try {
        const { studentId, classId } = req.body;

        if (!studentId || !classId) {
            return res.status(400).json({
                success: false,
                message: "Student ID and class ID are required."
            });
        }

        const [student, classExists] = await Promise.all([
            User.findOne({
                _id: studentId,
                role: "student",
                isActive: true
            }),
            Class.findOne({
                _id: classId,
                isActive: true
            })
        ]);

        if (!student || !classExists) {
            return res.status(404).json({
                success: false,
                message: "Active student or class not found."
            });
        }

        let enrollment = await Enrollment.findOne({
            studentId,
            classId
        });

        if (enrollment && enrollment.status === "active") {
            // Repair academic year for previously enrolled students.
            if (student.academicYear !== classExists.academicYear) {
                student.academicYear = classExists.academicYear;
                await student.save();
            }

            return res.status(409).json({
                success: false,
                message: "Student is already enrolled in this class."
            });
        }

        if (enrollment) {
            enrollment.status = "active";
            enrollment.enrolledAt = new Date();
            await enrollment.save();
        } else {
            enrollment = await Enrollment.create({
                studentId,
                classId,
                status: "active",
                enrolledAt: new Date()
            });
        }

        // Keep student's academic year synchronized with the class.
        student.academicYear = classExists.academicYear;
        await student.save();

        return res.status(200).json({
            success: true,
            message: "Student enrolled successfully.",
            enrollment
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ENROLLMENTS
const getEnrollments = async (req, res) => {
    try {
        const enrollments = await Enrollment.find()
            .populate("studentId", "name email studentId")
            .populate("classId", "name section academicYear");

        return res.status(200).json({
            success: true,
            count: enrollments.length,
            enrollments
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createTeacher,
    createStudent,
    getTeachers,
    getStudents,
    updateUser,
    toggleUserStatus,
    createClass,
    getClasses,
    updateClass,
    toggleClassStatus,
    createSubject,
    getSubjects,
    updateSubject,
    toggleSubjectStatus,
    assignTeacher,
    enrollStudent,
    getEnrollments
};