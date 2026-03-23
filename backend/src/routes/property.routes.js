const router = require("express").Router();
const {
  getProperties,
  addProperty,
  getPropertyById  // ✅ NEW
} = require("../controllers/property.controller");

router.get("/", getProperties);
router.post("/", addProperty);
router.get("/:id", getPropertyById);  // ✅ NEW - aa line add kari

module.exports = router;