const express = require("express");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    createAnnouncement,
    getAnnouncements,
    deleteAnnouncement
} = require("../controllers/announcementController");

const router = express.Router();

router.use(protect);

router.get("/", getAnnouncements);

router.post(
    "/",
    authorize("teacher", "admin"),
    createAnnouncement
);

router.delete(
    "/:id",
    authorize("teacher", "admin"),
    deleteAnnouncement
);

module.exports = router;