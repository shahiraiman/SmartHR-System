const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Expense = require('../models/Expense');
const Ledger = require('../models/Ledger');
const User = require('../models/User');
const NotificationService = require('../services/notificationService');
const BlockchainService = require('../services/blockchainService');

// @route   POST api/expenses
// @desc    Submit a new expense claim (Employee)
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { category, amount, attachment, notes } = req.body;

    const expense = new Expense({
      employee: req.user.id,
      category,
      amount,
      attachment,
      notes
    });

    await expense.save();
    res.json(expense);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/expenses
// @desc    Get all expenses (Admin) or user's expenses (Employee)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let expenses;

    if (req.user.role === 'admin') {
      expenses = await Expense.find()
        .populate('employee', ['name', 'email', 'department'])
        .populate('approvedBy', ['name', 'email'])
        .populate('ledgerEntry');
    } else {
      expenses = await Expense.find({ employee: req.user.id })
        .populate('approvedBy', ['name', 'email'])
        .populate('ledgerEntry');
    }

    res.json(expenses);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/expenses/:id
// @desc    Get expense by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate('employee', ['name', 'email', 'department'])
      .populate('approvedBy', ['name', 'email'])
      .populate('ledgerEntry');

    if (!expense) {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }

    // Authorization check
    if (req.user.role !== 'admin' && expense.employee._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    res.json(expense);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   PUT api/expenses/:id
// @desc    Update expense status (approve/reject) or mark paid
// @access  Private (Admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const { status, notes, blockchainHash } = req.body;

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }

    if (status) expense.status = status; // 'approved' | 'rejected' | 'paid'
    if (notes) expense.notes = notes;
    expense.approvedBy = req.user.id;

    // Optionally record blockchain hash directly on expense
    if (blockchainHash) {
      expense.blockchainHash = blockchainHash;
    }

    await expense.save();

    // Create notification for the employee
    if (status === 'approved' || status === 'rejected') {
      try {
        const approver = await User.findById(req.user.id).select('name');
        const populatedExpense = await Expense.findById(expense._id).populate('employee');
        await NotificationService.createExpenseNotification(populatedExpense, status, approver.name);
      } catch (notificationError) {
        console.error('Error creating notification:', notificationError);
        // Don't fail the request if notification fails
      }
    }

    res.json(expense);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST api/expenses/:id/ledger
// @desc    Record blockchain verification to ledger and link to expense
// @access  Private (Admin only)
router.post('/:id/ledger', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }

    const { hashValue, transactionType = 'claim' } = req.body;
    if (!hashValue) {
      return res.status(400).json({ msg: 'hashValue is required' });
    }

    const ledger = new Ledger({
      transactionType,
      referenceId: expense._id,
      hashValue
    });
    await ledger.save();

    expense.blockchainHash = hashValue;
    expense.ledgerEntry = ledger._id;
    await expense.save();

    const populated = await Expense.findById(expense._id)
      .populate('employee', ['name', 'email'])
      .populate('approvedBy', ['name', 'email'])
      .populate('ledgerEntry');

  res.json(populated);
} catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Expense claim not found' });
  }
  res.status(500).send('Server error');
}
});

router.post('/:id/ledger/auto', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    const { expense, ledger } = await BlockchainService.recordExpenseLedger(Expense, req.params.id);
    const populated = await Expense.findById(expense._id)
      .populate('employee', ['name', 'email'])
      .populate('approvedBy', ['name', 'email'])
      .populate('ledgerEntry');
    return res.json({ expense: populated, ledger });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/expenses/:id
// @desc    Delete an expense claim (only if pending unless admin)
// @access  Private (Owner or Admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }

    // Only owner or admin
    if (req.user.role !== 'admin' && expense.employee.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    // Employees can only delete AFTER approval or rejection
    if (req.user.role !== 'admin' && !['approved', 'rejected'].includes(expense.status)) {
      return res.status(400).json({ msg: 'Can only delete after approval/rejection' });
    }

    await expense.deleteOne();
    res.json({ msg: 'Expense claim removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Expense claim not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;
