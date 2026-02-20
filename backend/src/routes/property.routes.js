const router = require("express").Router();
const { getProperties, addProperty } = require("../controllers/property.controller");

router.get("/", getProperties);
router.post("/", addProperty);

module.exports = router;
