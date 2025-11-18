const mongoose = require('mongoose');

const PolicySchema = new mongoose.Schema({
  policy_type: { type: String, required: true, unique: true },
  rules: { type: Object, default: {} },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Policy', PolicySchema);