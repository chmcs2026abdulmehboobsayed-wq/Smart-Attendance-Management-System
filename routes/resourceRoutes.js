const express = require("express");
const multer = require("multer");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    uploadResource,
    getResources,
    updateResource,
    deleteResource
} = require("../controllers/resourceController");

const router = express.Router();

const allowedMimes = [
    "application/pdf",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain"
];

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    },

    fileFilter: (req, file, callback) => {
        if (!allowedMimes.includes(file.mimetype)) {
            return callback(
                new Error("Only PDF, PPT, PPTX, DOC, DOCX and TXT files are allowed.")
            );
        }

        callback(null, true);
    }
});

router.use(protect);

router.get("/", getResources);

router.post(
    "/",
    authorize("teacher", "admin"),
    upload.single("file"),
    uploadResource
);

router.patch(
    "/:id",
    authorize("teacher", "admin"),
    upload.single("file"),
    updateResource
);

router.delete(
    "/:id",
    authorize("teacher", "admin"),
    deleteResource
);

module.exports = router;