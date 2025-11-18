const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const Ledger = require('../models/Ledger')
const Payslip = require('../models/Payslip')
const Expense = require('../models/Expense')
const { canonicalize, buildPayslipHashInput, buildExpenseHashInput } = require('../services/blockchainService')

router.get('/', auth, async (req, res) => {
  try {
    if (!['admin','hr','manager'].includes((req.user.role||'').toLowerCase())) {
      return res.status(403).json({ msg: 'Not authorized' })
    }
    const limit = Math.min(Number(req.query.limit||50), 200)
    const items = await Ledger.find().sort({ timestamp: -1 }).limit(limit)
    return res.json(items)
  } catch (err) {
    return res.status(500).send('Server error')
  }
})

router.get('/:id/canonical', auth, async (req, res) => {
  try {
    if (!['admin','hr','manager'].includes((req.user.role||'').toLowerCase())) {
      return res.status(403).json({ msg: 'Not authorized' })
    }
    const led = await Ledger.findById(req.params.id)
    if (!led) return res.status(404).json({ msg: 'Ledger not found' })
    let input = ''
    if (led.transactionType === 'payroll') {
      const p = await Payslip.findById(led.referenceId)
      if (!p) return res.status(404).json({ msg: 'Payslip not found' })
      input = buildPayslipHashInput(p)
    } else if (led.transactionType === 'claim') {
      const e = await Expense.findById(led.referenceId)
      if (!e) return res.status(404).json({ msg: 'Expense not found' })
      input = buildExpenseHashInput(e)
    } else {
      input = canonicalize({ referenceId: led.referenceId })
    }
    return res.json({ canonicalInput: input })
  } catch (err) {
    return res.status(500).send('Server error')
  }
})

module.exports = router
