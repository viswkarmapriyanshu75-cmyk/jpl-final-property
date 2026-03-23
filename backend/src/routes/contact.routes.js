// ═══════════════════════════════════════════════════════
// Backend Routes needed for Contacts (Node.js / Express)
// File: routes/contacts.js
// ═══════════════════════════════════════════════════════

const express = require('express');
const router  = express.Router();
const Contact = require('../models/contact.model'); // your mongoose model

// ── GET all contacts ──────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json({ success: true, data: contacts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── DELETE a contact ──────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Contact deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH mark as read ────────────────────────────────
router.patch('/:id/read', async (req, res) => {
  try {
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json({ success: true, data: contact });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH update status ───────────────────────────────
// status can be: 'New' | 'In Progress' | 'Resolved' | 'Spam'
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status, isRead: true },   // also marks as read when status set
      { new: true }
    );
    res.json({ success: true, data: contact });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

// ═══════════════════════════════════════════════════════
// Mongoose Model (models/Contact.js)
// ═══════════════════════════════════════════════════════

/*
const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  name:    { type: String, required: true },
  email:   { type: String, required: true },
  phone:   { type: String },
  subject: { type: String },
  message: { type: String, required: true },
  isRead:  { type: Boolean, default: false },
  status:  { type: String, enum: ['New','In Progress','Resolved','Spam'], default: 'New' },
}, { timestamps: true });

module.exports = mongoose.model('Contact', contactSchema);
*/

// ═══════════════════════════════════════════════════════
// Register in app.js / server.js
// ═══════════════════════════════════════════════════════
/*
const contactRoutes = require('./routes/contacts');
app.use('/api/contacts', contactRoutes);
*/