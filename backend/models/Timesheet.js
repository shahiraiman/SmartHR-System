const mongoose = require('mongoose');

const TimesheetSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pay_period: { type: String, required: true }, // e.g., '2025-10'
  overtime_hours: { type: Number, default: 0 },
  unpaid_leave_days: { type: Number, default: 0 }
}, { timestamps: true });

TimesheetSchema.index({ employee: 1, pay_period: 1 }, { unique: true });

module.exports = mongoose.model('Timesheet', TimesheetSchema);