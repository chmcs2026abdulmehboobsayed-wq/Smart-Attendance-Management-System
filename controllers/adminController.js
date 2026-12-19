const User = require("../models/User");
const Class = require("../models/Class");
const Subject = require("../models/Subject");
const Enrollment = require("../models/Enrollment");
const TeacherAssignment = require("../models/TeacherAssignment");


// CREATE TEACHER
const createTeacher = async (req, res) => {
    try {
        let { name, email, password, employeeId } = req.body;

        name = name?.trim();
        email = email?.trim().toLowerCase();
        employeeId = employeeId?.trim();

        if (!name || !email || !password || !employeeId) {
            return res.status(400).json({
                success: false,
                message: "All teacher details are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        const existing = await User.findOne({
            $or: [
                { email },
                { employeeId, role: "teacher" }
            ]
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email or employee ID already exists."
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
            teacher: {
                id: teacher._id,
                name: teacher.name,
                email: teacher.email,
                employeeId: teacher.employeeId
            }
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Email or employee ID already exists."
                : error.message
        });
    }
};


// CREATE STUDENT
const createStudent = async (req, res) => {
    try {
        let { name, email, password, studentId } = req.body;

        name = name?.trim();
        email = email?.trim().toLowerCase();
        studentId = studentId?.trim();

        if (!name || !email || !password || !studentId) {
            return res.status(400).json({
                success: false,
                message: "All student details are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        const existing = await User.findOne({
            $or: [
                { email },
                { studentId, role: "student" }
            ]
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email or student ID already exists."
            });
        }

        const student = await User.create({
            name,
            email,
            password,
            studentId,
            role: "student"
        });

        return res.status(201).json({
            success: true,
            message: "Student created successfully.",
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                studentId: student.studentId
            }
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Email or student ID already exists."
                : error.message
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
            const normalizedEmail = email.trim().toLowerCase();

            if (!normalizedEmail) {
                return res.status(400).json({
                    success: false,
                    message: "Email cannot be empty."
                });
            }

            const duplicate = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: user._id }
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Email already exists."
                });
            }

            user.email = normalizedEmail;
        }

        if (user.role === "teacher" && employeeId !== undefined) {
            const normalizedId = employeeId.trim();

            if (!normalizedId) {
                return res.status(400).json({
                    success: false,
                    message: "Employee ID cannot be empty."
                });
            }

            const duplicate = await User.findOne({
                employeeId: normalizedId,
                role: "teacher",
                _id: { $ne: user._id }
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Employee ID already exists."
                });
            }

            user.employeeId = normalizedId;
        }

        if (user.role === "student" && studentId !== undefined) {
            const normalizedId = studentId.trim();

            if (!normalizedId) {
                return res.status(400).json({
                    success: false,
                    message: "Student ID cannot be empty."
                });
            }

            const duplicate = await User.findOne({
                studentId: normalizedId,
                role: "student",
                _id: { $ne: user._id }
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Student ID already exists."
                });
            }

            user.studentId = normalizedId;
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "User updated successfully."
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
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
                message: "All class details are required."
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
                ? "Class already exists."
                : error.message
        });
    }
};


// GET CLASSES
const getClasses = async (req, res) => {
    try {
        const classes = await Class.find()
            .populate("createdBy", "name email");

        return res.status(200).json({
            success: true,
            count: classes.length,
            classes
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
        const { name, code, classId, description } = req.body;

        if (!name?.trim() || !code?.trim() || !classId) {
            return res.status(400).json({
                success: false,
                message: "Subject name, code and class are required."
            });
        }

        const classExists = await Class.findById(classId);

        if (!classExists || !classExists.isActive) {
            return res.status(404).json({
                success: false,
                message: "Active class not found."
            });
        }

        const subject = await Subject.create({
            name: name.trim(),
            code: code.trim().toUpperCase(),
            classId,
            description: description || ""
        });

        return res.status(201).json({
            success: true,
            message: "Subject created successfully.",
            subject
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Subject code already exists in this class."
                : error.message
        });
    }
};


// GET SUBJECTS
const getSubjects = async (req, res) => {
    try {
        const subjects = await Subject.find()
            .populate("classId", "name section academicYear")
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


// ASSIGN TEACHER
const assignTeacher = async (req, res) => {
    try {
        const { teacherId } = req.body;
        const { subjectId } = req.params;

        if (!teacherId) {
            return res.status(400).json({
                success: false,
                message: "Teacher ID is required."
            });
        }

        const [subject, teacher] = await Promise.all([
            Subject.findById(subjectId),
            User.findOne({
                _id: teacherId,
                role: "teacher",
                isActive: true
            })
        ]);

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Active teacher not found."
            });
        }

        await TeacherAssignment.updateMany(
            {
                subjectId: subject._id,
                isActive: true
            },
            {
                $set: { isActive: false }
            }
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
            Class.findById(classId)
        ]);

        if (!student || !classExists || !classExists.isActive) {
            return res.status(404).json({
                success: false,
                message: "Student or active class not found."
            });
        }

        let enrollment = await Enrollment.findOne({
            studentId,
            classId
        });

        if (enrollment) {
            if (enrollment.status === "active") {
                return res.status(409).json({
                    success: false,
                    message: "Student is already enrolled in this class."
                });
            }

            enrollment.status = "active";
            enrollment.enrolledAt = new Date();

            await enrollment.save();

            return res.status(200).json({
                success: true,
                message: "Student enrollment reactivated successfully.",
                enrollment
            });
        }

        enrollment = await Enrollment.create({
            studentId,
            classId
        });

        return res.status(201).json({
            success: true,
            message: "Student enrolled successfully.",
            enrollment
        });

    } catch (error) {
        return res.status(error.code === 11000 ? 409 : 500).json({
            success: false,
            message: error.code === 11000
                ? "Student is already enrolled in this class."
                : error.message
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
    createSubject,
    getSubjects,
    assignTeacher,
    enrollStudent,
    getEnrollments
};