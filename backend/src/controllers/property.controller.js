const Property = require("../models/property.model");

exports.getProperties = async (req, res) => {
  try {
    const properties = await Property.find();
    res.json({ success: true, data: properties });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.addProperty = async (req, res) => {
  try {
    const property = await Property.create(req.body);
    res.json({ success: true, data: property });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ NEW - Single property by ID
exports.getPropertyById = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ success: false, message: "Property not found" });
    }

    res.json({ success: true, data: property });
  } catch (err) {
    console.error("getPropertyById error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};