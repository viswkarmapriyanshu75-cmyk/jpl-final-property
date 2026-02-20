const Booking = require("../models/booking.model");

// 🔍 CHECK AVAILABILITY
const checkAvailability = async (req, res) => {
  try {
    const { propertyId, checkInDate, checkOutDate } = req.body;

    const conflict = await Booking.findOne({
      propertyId,
      checkInDate: { $lt: checkOutDate },
      checkOutDate: { $gt: checkInDate }
    });

    res.json({ available: !conflict });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Availability check failed" });
  }
};

// 🏠 CREATE BOOKING
const createBooking = async (req, res) => {
  try {
    console.log("🔥 API HIT");
    console.log("📦 BODY:", req.body);

    const booking = new Booking(req.body);
    console.log("🧠 BEFORE SAVE");

    const savedBooking = await booking.save();
    console.log("✅ SAVED:", savedBooking._id);

    res.status(201).json(savedBooking);
  } catch (error) {
    console.error("❌ SAVE FAILED:", error);
    res.status(500).json({ message: error.message });
  }
};


module.exports = {
  checkAvailability,
  createBooking
};
