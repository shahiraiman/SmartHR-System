const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
// Ensure blockchain fields are added to Payslip schema
require('../models/bootstrapBlockchain');
const Payslip = require('../models/Payslip');
const Ledger = require('../models/Ledger');
const User = require('../models/User');
const BlockchainService = require('../services/blockchainService');

// @route   POST api/payslips
// @desc    Create a payslip
// @access  Private (HR and Admin only)
router.post('/', auth, async (req, res) => {
  try {
    // Check user role
    if (req.user.role !== 'hr' && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const {
      employee,
      month,
      year,
      basicSalary,
      allowances,
      overtime,
      bonus,
      deductions,
      tax,
      notes
    } = req.body;

    // Calculate net salary
    const netSalary = basicSalary + allowances + overtime + bonus - deductions - tax;

    // Create payslip
    const payslip = new Payslip({
      employee,
      month,
      year,
      basicSalary,
      allowances,
      overtime,
      bonus,
      deductions,
      tax,
      netSalary,
      notes
    });

    await payslip.save();

    // Emit real-time event
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('payslip_created', payslip);
      io.to(`user:${employee}`).emit('payslip_created', payslip);
    }

    res.json(payslip);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/payslips
// @desc    Get all payslips (HR and Admin) or user's payslips (Employee)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let payslips;
    
    // If HR or Admin, get all payslips
  if (req.user.role === 'hr' || req.user.role === 'admin') {
      payslips = await Payslip
        .find()
        .populate('employee', ['name', 'email', 'department', 'position']);
    } else {
      // If employee, get only their payslips and include up-to-date employee info
      payslips = await Payslip
        .find({ employee: req.user.id })
        .populate('employee', ['name', 'email', 'department', 'position']);
    }
    
    res.json(payslips);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/payslips/:id
// @desc    Get payslip by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const payslip = await Payslip.findById(req.params.id).populate('employee', ['name', 'email']);
    
    if (!payslip) {
      return res.status(404).json({ msg: 'Payslip not found' });
    }

    // Check if user is authorized to view this payslip
    if (req.user.role !== 'hr' && req.user.role !== 'admin' && 
        payslip.employee._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    res.json(payslip);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Payslip not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   PUT api/payslips/:id
// @desc    Update payslip status
// @access  Private (HR and Admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    // Check user role
    if (req.user.role !== 'hr' && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const { status, paymentDate, blockchainHash, blockchainVerified } = req.body;
    
    const payslip = await Payslip.findById(req.params.id);
    
    if (!payslip) {
      return res.status(404).json({ msg: 'Payslip not found' });
    }

    // Update fields
    payslip.status = status || payslip.status;
    if (status === 'paid') {
      payslip.paymentDate = paymentDate || new Date();
    }

    // Optionally update blockchain fields
    if (typeof blockchainHash === 'string') {
      payslip.blockchainHash = blockchainHash;
    }
    if (typeof blockchainVerified === 'boolean') {
      payslip.blockchainVerified = blockchainVerified;
    }

    await payslip.save();

    // Emit real-time event
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('payslip_updated', payslip);
      io.to(`user:${payslip.employee}`).emit('payslip_updated', payslip);
    }

    res.json(payslip);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Payslip not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST api/payslips/:id/ledger
// @desc    Record blockchain verification to ledger and link to payslip
// @access  Private (HR and Admin only)
router.post('/:id/ledger', auth, async (req, res) => {
  try {
    // Check user role
    if (req.user.role !== 'hr' && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const payslip = await Payslip.findById(req.params.id);
    if (!payslip) {
      return res.status(404).json({ msg: 'Payslip not found' });
    }

    const { hashValue, transactionType = 'payroll' } = req.body;
    if (!hashValue) {
      return res.status(400).json({ msg: 'hashValue is required' });
    }

    // Create ledger entry
    const ledger = new Ledger({
      transactionType,
      referenceId: payslip._id,
      hashValue
    });
    await ledger.save();

    // Link ledger to payslip and set verification flags
    payslip.blockchainHash = hashValue;
    payslip.blockchainVerified = true;
    payslip.ledgerEntry = ledger._id;
    await payslip.save();

    const populated = await Payslip.findById(payslip._id).populate('employee', ['name', 'email']);

    // Emit real-time event
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('payslip_updated', populated);
      io.to(`user:${payslip.employee}`).emit('payslip_updated', populated);
    }

  return res.json(populated);
} catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Payslip not found' });
  }
  res.status(500).send('Server error');
}
});

router.post('/:id/ledger/auto', auth, async (req, res) => {
  try {
    if (req.user.role !== 'hr' && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    const { payslip, ledger } = await BlockchainService.recordPayslipLedger(req.params.id);
    const populated = await Payslip.findById(payslip._id).populate('employee', ['name', 'email']);
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('payslip_updated', populated);
      io.to(`user:${payslip.employee}`).emit('payslip_updated', populated);
    }
    return res.json({ payslip: populated, ledger });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Payslip not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;
