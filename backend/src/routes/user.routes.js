const router = require("express").Router();
const { getProfile, updateProfile } = require("../controllers/user.controller");
const { verifyToken } = require("../middleware/auth.middleware");

// GET  /api/user/profile  — fetch logged-in user profile
router.get("/profile", verifyToken, getProfile);

// PUT  /api/user/profile  — update logged-in user profile
router.put("/profile", verifyToken, updateProfile);

module.exports = router;