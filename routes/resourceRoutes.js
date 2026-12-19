const express = require("express");
const multer = require("multer");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    uploadResource,
    getResources,
    deleteResource
} = require("../controllers/resourceController");

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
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

router.delete(
    "/:id",
    authorize("teacher", "admin"),
    deleteResource
);

module.exports = router;