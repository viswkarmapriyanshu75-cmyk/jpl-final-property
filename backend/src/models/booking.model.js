const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  // Property info
  propertyId:    { type: String, required: true },
  propertyTitle: { type: String, default: "" },

  // Room info
  roomId:        { type: Number, required: true },
  roomType:      { type: String, default: "" },
  roomPrice:     { type: Number, default: 0 },
  discountPercent: { type: Number, default: 0 },
  finalPrice:    { type: Number, default: 0 },

  // Dates & duration
  checkInDate:   { type: Date, required: true },
  checkOutDate:  { type: Date, required: true },
  nights:        { type: Number, default: 0 },
  totalRent:     { type: Number, default: 0 },

  // User info
  userId:        { type: String, default: "guest" },
  userName:      { type: String, default: "" },
  userEmail:     { type: String, default: "" },

  // Booking status
  status: {
    type:    String,
    enum:    ["pending", "approved", "rejected"],
    default: "pending"
  },

  requestedAt: { type: Date, default: Date.now },

}, { timestamps: true });

module.exports = mongoose.model("Booking", bookingSchema);