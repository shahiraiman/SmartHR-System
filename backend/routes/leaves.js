const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Leave = require('../models/Leave');
const User = require('../models/User');
const NotificationService = require('../services/notificationService');

// @route   POST api/leaves
// @desc    Create a leave request
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const {
      leaveType,
      startDate,
      endDate,
      reason,
      medicalCertificate
    } = req.body;

    // Create leave request
    const leave = new Leave({
      employee: req.user.id,
      leaveType,
      startDate,
      endDate,
      reason,
      medicalCertificate
    });

    await leave.save();
    res.json(leave);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/leaves
// @desc    Get all leaves (HR/Admin/Manager) or user's leaves (Employee)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let leaves;
    
    // If HR, Admin, or Manager, get all leaves
    if (req.user.role === 'hr' || req.user.role === 'admin' || req.user.role === 'manager') {
      leaves = await Leave.find()
        .populate('employee', ['name', 'email', 'department'])
        .populate('approvedBy', ['name', 'email']);
    } else {
      // If employee, get only their leaves
      leaves = await Leave.find({ employee: req.user.id })
        .populate('approvedBy', ['name', 'email']);
    }
    
    res.json(leaves);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/leaves/:id
// @desc    Get leave by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id)
      .populate('employee', ['name', 'email', 'department'])
      .populate('approvedBy', ['name', 'email']);
    
    if (!leave) {
      return res.status(404).json({ msg: 'Leave request not found' });
    }

    // Check if user is authorized to view this leave
    if (req.user.role !== 'hr' && req.user.role !== 'admin' && req.user.role !== 'manager' && 
        leave.employee._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    res.json(leave);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Leave request not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   PUT api/leaves/:id
// @desc    Update leave status (approve/reject)
// @access  Private (HR, Admin, Manager only)
router.put('/:id', auth, async (req, res) => {
  try {
    // Check user role
    if (req.user.role !== 'hr' && req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const { status, comments } = req.body;
    
    const leave = await Leave.findById(req.params.id);
    
    if (!leave) {
      return res.status(404).json({ msg: 'Leave request not found' });
    }

    // Update fields
    leave.status = status;
    leave.comments = comments || leave.comments;
    leave.approvedBy = req.user.id;

    await leave.save();

    // Create notification for the employee
    if (status === 'approved' || status === 'rejected') {
      try {
        const approver = await User.findById(req.user.id).select('name');
        const populatedLeave = await Leave.findById(leave._id).populate('employee');
        await NotificationService.createLeaveNotification(populatedLeave, status, approver.name);
      } catch (notificationError) {
        console.error('Error creating notification:', notificationError);
        // Don't fail the request if notification fails
      }
    }

    res.json(leave);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Leave request not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/leaves/:id
// @desc    Delete a leave request
// @access  Private (Owner or HR/Admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    
    if (!leave) {
      return res.status(404).json({ msg: 'Leave request not found' });
    }

    // Check if user is authorized to delete this leave
    if (req.user.role !== 'hr' && req.user.role !== 'admin' && req.user.role !== 'manager' &&
        leave.employee.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    // Allow owners and privileged roles to delete regardless of status
    // Policy: If user is owner or HR/Admin/Manager, permit deletion

    // Use deleteOne instead of deprecated remove (Mongoose v7)
    await leave.deleteOne();
    res.json({ msg: 'Leave request removed' });
  } catch (err) {
    console.error(err.message);
    // Handle invalid ObjectId casting consistently
    if (err.kind === 'ObjectId' || err.name === 'CastError') {
      return res.status(404).json({ msg: 'Leave request not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;