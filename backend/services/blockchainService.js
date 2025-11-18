const crypto = require('crypto')
const Ledger = require('../models/Ledger')
const Payslip = require('../models/Payslip')
require('../models/bootstrapBlockchain')
const ChainService = require('./chainService')

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex')
}

function canonicalize(data) {
  if (data === null || data === undefined) return ''
  if (typeof data !== 'object') return String(data)
  if (Array.isArray(data)) return `[${data.map(canonicalize).join(',')}]`
  const keys = Object.keys(data).sort()
  return `{${keys.map(k => `${k}:${canonicalize(data[k])}`).join(',')}}`
}

function buildPayslipHashInput(p) {
  return canonicalize({
    employee: String(p.employee),
    period: `${p.year}-${String(p.month).padStart(2, '0')}`,
    basicSalary: p.basicSalary,
    allowances: p.allowances,
    overtime: p.overtime,
    bonus: p.bonus,
    deductions: p.deductions,
    tax: p.tax,
    netSalary: p.netSalary,
    earnings_breakdown: p.earnings_breakdown || {},
    deductions_breakdown: p.deductions_breakdown || {},
    gross_earnings: p.gross_earnings || 0,
    total_deductions: p.total_deductions || 0,
    net_pay: p.net_pay || 0,
    status: p.status,
    paymentDate: p.paymentDate ? new Date(p.paymentDate).toISOString() : ''
  })
}

function buildExpenseHashInput(e) {
  return canonicalize({
    employee: String(e.employee),
    category: e.category,
    amount: e.amount,
    status: e.status,
    notes: e.notes || '',
    approvedBy: e.approvedBy ? String(e.approvedBy) : ''
  })
}

async function recordPayslipLedger(payslipId) {
  const doc = await Payslip.findById(payslipId)
  if (!doc) throw new Error('Payslip not found')
  const hashInput = buildPayslipHashInput(doc)
  const hashValue = sha256Hex(hashInput)
  const ledger = new Ledger({ transactionType: 'payroll', referenceId: doc._id, hashValue })
  await ledger.save()
  const anchored = await ChainService.anchorHash(hashValue).catch(() => ({ txHash: null, chain: null }))
  if (anchored && anchored.txHash) {
    ledger.txHash = anchored.txHash
    ledger.chain = anchored.chain
    ledger.onChain = true
    await ledger.save()
  }
  doc.blockchainHash = hashValue
  doc.blockchainVerified = true
  doc.ledgerEntry = ledger._id
  await doc.save()
  return { payslip: doc, ledger }
}

async function recordExpenseLedger(expenseModel, expenseId) {
  const Expense = expenseModel
  const doc = await Expense.findById(expenseId)
  if (!doc) throw new Error('Expense not found')
  const hashInput = buildExpenseHashInput(doc)
  const hashValue = sha256Hex(hashInput)
  const ledger = new Ledger({ transactionType: 'claim', referenceId: doc._id, hashValue })
  await ledger.save()
  const anchored = await ChainService.anchorHash(hashValue).catch(() => ({ txHash: null, chain: null }))
  if (anchored && anchored.txHash) {
    ledger.txHash = anchored.txHash
    ledger.chain = anchored.chain
    ledger.onChain = true
    await ledger.save()
  }
  doc.blockchainHash = hashValue
  doc.ledgerEntry = ledger._id
  await doc.save()
  return { expense: doc, ledger }
}

module.exports = {
  sha256Hex,
  canonicalize,
  buildPayslipHashInput,
  buildExpenseHashInput,
  recordPayslipLedger,
  recordExpenseLedger
}
