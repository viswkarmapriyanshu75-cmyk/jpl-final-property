// File: backend/src/models/Contact.js

const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true, trim: true },
    email:   { type: String, required: true, trim: true, lowercase: true },
    phone:   { type: String, trim: true, default: '' },
    subject: { type: String, trim: true, default: '' },
    message: { type: String, required: true },
    isRead:  { type: Boolean, default: false },
    status:  {
      type: String,
      enum: ['New', 'In Progress', 'Resolved', 'Spam'],
      default: 'New',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Contact', contactSchema);