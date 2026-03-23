const propertySchema = new mongoose.Schema({
  title:       { type: String, required: true },
  location:    { type: String, required: true },
  price:       { type: Number, required: true },
  description: { type: String, default: "" },
  image:       { type: String, default: "" },
  availableFrom: { type: String, default: "" },
  visitDays:   { type: String, default: "All Days" },
  visitTime:   { type: String, default: "9AM-9PM" },

  // ✅ Property હંમેશા available રહે
  // Room booking dates calendar માં block થાય
  available: { type: Boolean, default: true },

}, { timestamps: true });
