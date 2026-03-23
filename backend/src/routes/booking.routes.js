const router  = require("express").Router();
const {
  createBooking,
  getBookings,
  updateBookingStatus,
  getAllBookings,
} = require("../controllers/booking.controller");

// Calendar availability fetch  — GET /api/bookings?propertyId=...&roomId=...
router.get("/", getBookings);

// Admin — all bookings         — GET /api/bookings/all
router.get("/all", getAllBookings);

// New booking request          — POST /api/bookings
router.post("/", createBooking);

// Admin approve / reject       — PATCH /api/bookings/:id
router.patch("/:id", updateBookingStatus);

module.exports = router;
