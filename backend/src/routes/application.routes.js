const express = require('express');
const router = express.Router();
const Application = require('../models/Application');

router.post('/apply', async (req, res) => {
  try {
    console.log("Received Data:", req.body); // 👈 ADD THIS

    const newApp = new Application(req.body);
    await newApp.save();

    res.json({ message: "Saved successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;