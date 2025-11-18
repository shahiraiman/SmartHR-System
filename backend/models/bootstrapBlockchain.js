const mongoose = require('mongoose');
const Payslip = require('./Payslip');

// Extend Payslip schema with blockchain fields at runtime
if (Payslip && Payslip.schema) {
  Payslip.schema.add({
    blockchainHash: { type: String, default: null },
    blockchainVerified: { type: Boolean, default: false },
    ledgerEntry: { type: mongoose.Schema.Types.ObjectId, ref: 'Ledger', default: null }
  });
}

module.exports = true;