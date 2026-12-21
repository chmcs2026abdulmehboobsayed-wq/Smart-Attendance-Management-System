const express = require("express");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const {
    createDispute,
    getMyDisputes,
    getDisputes,
    reviewDispute,
    getAuditHistory
} = require("../controllers/correctionController");

const router = express.Router();

// Student routes
router.post(
    "/",
    protect,
    authorize("student"),
    createDispute
);

router.get(
    "/my-disputes",
    protect,
    authorize("student"),
    getMyDisputes
);

// Teacher and Admin routes
router.get(
    "/",
    protect,
    authorize("teacher", "admin"),
    getDisputes
);

router.patch(
    "/:disputeId/review",
    protect,
    authorize("teacher", "admin"),
    reviewDispute
);

// Admin audit history
router.get(
    "/audit-history",
    protect,
    authorize("admin"),
    getAuditHistory
);

module.exports = router;