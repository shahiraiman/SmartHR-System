const mongoose = require('mongoose');

// Blockchain Ledger Schema aligned to provided data dictionary
// Fields mapped:
// - transactionType (NOT NULL) e.g., 'claim', 'payroll', 'leave'
// - referenceId (NOT NULL) ObjectId of related record
// - hashValue (STRING(256) NOT NULL)
// - timestamp (DEFAULT CURRENT_TIMESTAMP)

const LedgerSchema = new mongoose.Schema({
  transactionType: {
    type: String,
    enum: ['claim', 'payroll', 'leave'],
    required: true
  },
  referenceId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  hashValue: {
    type: String,
    required: true,
    maxlength: 256
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  chain: {
    type: String
  },
  txHash: {
    type: String
  },
  onChain: {
    type: Boolean,
    default: false
  }
}, { timestamps: false });

module.exports = mongoose.model('Ledger', LedgerSchema);
