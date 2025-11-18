const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const Expense = require('../models/Expense');
const Payslip = require('../models/Payslip');
const Timesheet = require('../models/Timesheet');
const Notification = require('../models/Notification');
const Ledger = require('../models/Ledger');

// @route   GET api/employees
// @desc    Get all employees
// @access  Private (HR, Admin, Manager)
router.get('/', auth, async (req, res) => {
  try {
    // Check user role
    if (req.user.role !== 'hr' && req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const employees = await User.find().select('-password');
    res.json(employees);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/employees/:id
// @desc    Get employee by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const employee = await User.findById(req.params.id).select('-password');
    
    if (!employee) {
      return res.status(404).json({ msg: 'Employee not found' });
    }

    // Check if user is authorized to view this employee
    if (req.user.role !== 'hr' && req.user.role !== 'admin' && req.user.role !== 'manager' && 
        employee._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    res.json(employee);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Employee not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   PUT api/employees/:id
// @desc    Update employee information
// @access  Private (HR, Admin or Self)
router.put('/:id', auth, async (req, res) => {
  try {
    const employee = await User.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ msg: 'Employee not found' });
    }

    // Check if user is authorized to update this employee
    if (req.user.role !== 'hr' && req.user.role !== 'admin' && 
        employee._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const { name, email, department, position } = req.body;

    // Update fields
    if (name) employee.name = name;
    if (email) employee.email = email;
    if (department) employee.department = department;
    if (position) employee.position = position;

    // Only HR and Admin can update role
    if (req.body.role && (req.user.role === 'hr' || req.user.role === 'admin')) {
      employee.role = req.body.role;
    }

    await employee.save();
    res.json(employee);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Employee not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/employees/:id
// @desc    Delete an employee
// @access  Private (HR, Admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    // Check user role
    if (req.user.role !== 'hr' && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const employee = await User.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ msg: 'Employee not found' });
    }

    // Prevent deleting admin accounts
    if (employee.role === 'admin' && req.user.role !== 'admin') {
      return res.status(403).json({ msg: 'Not authorized to delete admin accounts' });
    }

    const userId = employee._id;

    const leaves = await Leave.find({ employee: userId }).select('_id');
    const expenses = await Expense.find({ employee: userId }).select('_id');
    const payslips = await Payslip.find({ employee: userId }).select('_id');

    const leafIds = leaves.map(d => d._id);
    const expenseIds = expenses.map(d => d._id);
    const payslipIds = payslips.map(d => d._id);

    const [leaveRes, expenseRes, payslipRes, timesheetRes, notifRes, empRes] = await Promise.all([
      Leave.deleteMany({ employee: userId }),
      Expense.deleteMany({ employee: userId }),
      Payslip.deleteMany({ employee: userId }),
      Timesheet.deleteMany({ employee: userId }),
      Notification.deleteMany({ recipient: userId }),
      Employee.deleteOne({ user: userId })
    ]);

    await Ledger.deleteMany({ referenceId: { $in: [...leafIds, ...expenseIds, ...payslipIds] } });

    await User.deleteOne({ _id: userId });
    res.json({ msg: 'Employee and related data removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Employee not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;