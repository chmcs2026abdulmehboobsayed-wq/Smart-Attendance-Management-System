const express = require("express");
const multer = require("multer");

const { protect } = require("../middleware/authMiddleware");

const {
    getProfile,
    updateProfile,
    updateProfilePhoto,
    removeProfilePhoto,
    changePassword
} = require("../controllers/profileController");

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },

    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error("Only JPG, PNG and WEBP images are allowed.")
            );
        }

        callback(null, true);
    }
});

router.use(protect);

router.get("/", getProfile);

router.put("/", updateProfile);

router.post(
    "/photo",
    upload.single("photo"),
    updateProfilePhoto
);

router.delete("/photo", removeProfilePhoto);

router.patch("/password", changePassword);

module.exports = router;