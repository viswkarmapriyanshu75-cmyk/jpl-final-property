const Booking = require("../models/booking.model");

exports.createBooking = async (req, res) => {
  try {
    console.log("📥 New booking request:", req.body);

    const { propertyId, roomId, checkInDate, checkOutDate } = req.body;
    if (!propertyId || !roomId || !checkInDate || !checkOutDate) {
      return res.status(400).json({
        message: "propertyId, roomId, checkInDate, checkOutDate required"
      });
    }

    const conflict = await Booking.findOne({
      propertyId,
      roomId,
      status: { $in: ["pending", "approved"] },
      $or: [
        { checkInDate:  { $lt: new Date(checkOutDate) },
          checkOutDate: { $gt: new Date(checkInDate)  } }
      ]
    });

    if (conflict) {
      return res.status(409).json({
        message: "❌ Room already booked for selected dates",
        conflict: {
          checkInDate:  conflict.checkInDate,
          checkOutDate: conflict.checkOutDate,
          status:       conflict.status
        }
      });
    }

    const booking = new Booking(req.body);
    await booking.save();

    console.log("✅ Booking saved:", booking._id);
    res.status(201).json({
      message: "Booking saved successfully",
      data: booking
    });

  } catch (err) {
    console.error("❌ createBooking error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getBookings = async (req, res) => {
  try {
    const { propertyId, roomId } = req.query;

    // ── DEBUG: શું આવ્યું frontend થી ──
    console.log("🔍 getBookings query:", req.query);
    console.log("🔍 propertyId:", propertyId, "| type:", typeof propertyId);
    console.log("🔍 roomId:", roomId, "| type:", typeof roomId);

    // ── Database માં શું છે તે પહેલા જુઓ ──
    const allBookings = await Booking.find({});
    console.log("📦 Total bookings in DB:", allBookings.length);
    console.log("📦 All bookings:", JSON.stringify(allBookings.map(b => ({
      propertyId: b.propertyId,
      roomId: b.roomId,
      status: b.status,
      checkIn: b.checkInDate,
      checkOut: b.checkOutDate
    })), null, 2));

    // ── Filter build ──
    const filter = {
      status: { $in: ["pending", "approved"] }
    };

    if (propertyId) filter.propertyId = propertyId;
    if (roomId)     filter.roomId = Number(roomId);

    console.log("🔍 Filter applied:", JSON.stringify(filter));

    const bookings = await Booking.find(filter)
      .select("propertyId roomId checkInDate checkOutDate status");

    console.log("✅ Matched bookings:", bookings.length);
    console.log("✅ Matched data:", JSON.stringify(bookings, null, 2));

    res.json({ data: bookings });

  } catch (err) {
    console.error("❌ getBookings error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const { id }     = req.params;
    const { status } = req.body;

    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const booking = await Booking.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json({ message: `Booking ${status}`, data: booking });

  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json({ data: bookings });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};