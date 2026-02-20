const Property = require("../models/property.model");

exports.getProperties = async (req, res) => {
  const properties = await Property.find();
  res.json(properties);
};

exports.addProperty = async (req, res) => {
  const property = await Property.create(req.body);
  res.json(property);
};
