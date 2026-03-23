const mongoose = require('mongoose');

const ApplicationSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: String,
  phone: String,
  address: String,
  city: String,
  state: String,
  employed: String,
  employer: String,
  salary: String,
  evicted: String,
  felony: String,
  bankruptcy: String,
  pets: String,
  petDesc: String,
  signature: String
}, { timestamps: true });

module.exports = mongoose.model('Application', ApplicationSchema);