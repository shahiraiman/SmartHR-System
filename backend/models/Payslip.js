const mongoose = require('mongoose');

const PayslipSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // New: canonical pay period string for retrieval like '2025-10'
  pay_period: {
    type: String
  },
  month: {
    type: Number,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  basicSalary: {
    type: Number,
    required: true
  },
  allowances: {
    type: Number,
    default: 0
  },
  overtime: {
    type: Number,
    default: 0
  },
  bonus: {
    type: Number,
    default: 0
  },
  deductions: {
    type: Number,
    default: 0
  },
  tax: {
    type: Number,
    default: 0
  },
  netSalary: {
    type: Number,
    required: true
  },
  // New: extended breakdown fields to align with Payroll System spec
  earnings_breakdown: { type: Object, default: {} },
  deductions_breakdown: { type: Object, default: {} },
  gross_earnings: { type: Number, default: 0 },
  total_deductions: { type: Number, default: 0 },
  net_pay: { type: Number, default: 0 },
  // New: manual override controls so admins can set pay directly
  manualOverride: { type: Boolean, default: false },
  overrideComponents: { type: Object, default: {} },
  overrideNotes: { type: String },
  locked: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['draft', 'approved', 'paid'],
    default: 'draft'
  },
  paymentDate: {
    type: Date
  },
  notes: {
    type: String
  }
}, { timestamps: true });

module.exports = mongoose.model('Payslip', PayslipSchema);