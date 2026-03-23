const User = require("../models/user.model");

// ─── GET /api/user/profile ────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    // req.user.id comes from verifyToken middleware
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (err) {
    console.error("getProfile error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PUT /api/user/profile ────────────────────────────────────
exports.updateProfile = async (req, res) => {
  try {
    const { name, email, phone, city, photoUrl } = req.body;

    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { name, email, phone, city, photoUrl },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updated) return res.status(404).json({ message: "User not found" });

    res.json(updated);
  } catch (err) {
    console.error("updateProfile error:", err);
    res.status(500).json({ message: "Server error" });
  }
};