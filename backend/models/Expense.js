const mongoose = require('mongoose');

// Expenses Claim Schema aligned to provided data dictionary
// Fields mapped:
// - employee (emp_id FK)
// - category (STRING(100))
// - amount (FLOAT)
// - status (STRING(20) default 'pending')
// - attachment (STRING(255) nullable)
// - blockchainHash (STRING(256) nullable)
// - approvedBy (user who approved/rejected)
// - notes (optional remarks)
// - ledgerEntry (reference to Ledger entry when verified)

const ExpenseSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    trim: true,
    required: true,
    maxlength: 100
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'paid'],
    default: 'pending'
  },
  attachment: {
    type: String // File path or URL
  },
  blockchainHash: {
    type: String,
    maxlength: 256
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: {
    type: String
  },
  ledgerEntry: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ledger'
  }
}, { timestamps: true });

module.exports = mongoose.model('Expense', ExpenseSchema);