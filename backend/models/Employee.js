const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  bank_account_details: {
    account_number: String,
    bank_name: String,
    routing_number: String
  },
  tax_information: {
    tax_id: String,
    country: String,
    brackets: [
      {
        up_to: Number,
        rate: Number
      }
    ],
    flat_rate: Number
  },
  compensation: {
    base_salary: { type: Number, required: true }, // monthly
    allowances: { type: Object, default: {} } // e.g., { housing: 500, transport: 150 }
  },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Employee', EmployeeSchema);