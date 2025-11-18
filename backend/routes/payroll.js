const express = require('express');
const router = express.Router();
const { runPayroll } = require('../services/payrollEngine');
const Payslip = require('../models/Payslip');
const mongoose = require('mongoose');

// POST /api/payroll/run
router.post('/run', async (req, res) => {
  try {
    const { pay_period } = req.body || {};
    if (!pay_period || !/^\d{4}-\d{2}$/.test(pay_period)) {
      return res.status(400).json({ message: 'Invalid pay_period. Expected YYYY-MM.' });
    }

    const results = await runPayroll(pay_period);
    res.status(200).json({ message: 'Payroll run completed', count: results.length, results });
  } catch (error) {
    console.error('Error running payroll:', error);
    res.status(500).json({ message: 'Failed to run payroll', error: error.message });
  }
});

// GET /api/employees/:id/payslips?period=YYYY-MM
router.get('/employees/:id/payslips', async (req, res) => {
  try {
    const { id } = req.params;
    const { period } = req.query;
    if (!period || !/^\d{4}-\d{2}$/.test(period)) {
      return res.status(400).json({ message: 'Invalid period. Expected YYYY-MM.' });
    }

    const payslip = await Payslip
      .findOne({ employee: id, pay_period: period })
      .populate('employee', ['name', 'email', 'department', 'position']);
    if (!payslip) return res.status(404).json({ message: 'Payslip not found' });
    res.json(payslip);
  } catch (error) {
    console.error('Error fetching payslip:', error);
    res.status(500).json({ message: 'Failed to fetch payslip', error: error.message });
  }
});

module.exports = router;

// Manual override: POST /api/payroll/manual
// Body: { employeeId, pay_period, components: { base_salary, allowances, overtime_pay, bonus, tax, unpaid_leave, fixed }, notes, lock }
router.post('/manual', async (req, res) => {
  try {
    const { employeeId, pay_period, components = {}, notes, lock } = req.body || {};
    if (!employeeId || !mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ message: 'Valid employeeId is required' });
    }
    if (!pay_period || !/^\d{4}-\d{2}$/.test(pay_period)) {
      return res.status(400).json({ message: 'Invalid pay_period. Expected YYYY-MM.' });
    }

    // Compute totals if not provided
    const base = Number(components.base_salary || 0);
    const allowances = Number(components.allowances || 0);
    const overtimePay = Number(components.overtime_pay || 0);
    const bonus = Number(components.bonus || 0);
    const tax = Number(components.tax || 0);
    const unpaidLeave = Number(components.unpaid_leave || 0);
    const fixed = Number(components.fixed || 0);

    const gross = (components.gross_earnings != null)
      ? Number(components.gross_earnings)
      : base + allowances + overtimePay + bonus;
    const totalDeductions = (components.total_deductions != null)
      ? Number(components.total_deductions)
      : tax + unpaidLeave + fixed;
    const net = (components.net_pay != null)
      ? Number(components.net_pay)
      : gross - totalDeductions;

    const [yearStr, monthStr] = pay_period.split('-');
    const month = parseInt(monthStr, 10);
    const year = parseInt(yearStr, 10);

    const earnings_breakdown = {
      base_salary: base,
      allowances,
      overtime_pay: overtimePay,
      bonus
    };
    const deductions_breakdown = {
      tax,
      unpaid_leave: unpaidLeave,
      fixed
    };

    const doc = await Payslip.findOneAndUpdate(
      { employee: employeeId, pay_period },
      {
        $set: {
          employee: employeeId,
          pay_period,
          month,
          year,
          basicSalary: base,
          allowances,
          overtime: overtimePay,
          bonus,
          deductions: unpaidLeave + fixed,
          tax,
          netSalary: net,
          earnings_breakdown,
          deductions_breakdown,
          gross_earnings: gross,
          total_deductions: totalDeductions,
          net_pay: net,
          manualOverride: true,
          overrideComponents: components,
          overrideNotes: notes || '',
          locked: Boolean(lock)
        }
      },
      { upsert: true, new: true }
    );

    return res.json({ message: 'Manual payslip set', payslip: doc });
  } catch (error) {
    console.error('Error setting manual payslip:', error);
    res.status(500).json({ message: 'Failed to set manual payslip', error: error.message });
  }
});

// Lock/unlock payslip to prevent recompute on reruns
router.put('/employees/:id/payslips/:period/lock', async (req, res) => {
  try {
    const { id, period } = req.params;
    const { locked } = req.body || {};
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Valid employee id is required' });
    }
    if (!period || !/^\d{4}-\d{2}$/.test(period)) {
      return res.status(400).json({ message: 'Invalid period. Expected YYYY-MM.' });
    }
    const doc = await Payslip.findOneAndUpdate(
      { employee: id, pay_period: period },
      { $set: { locked: Boolean(locked) } },
      { new: true }
    );
    if (!doc) return res.status(404).json({ message: 'Payslip not found' });
    res.json({ message: 'Lock state updated', payslip: doc });
  } catch (error) {
    console.error('Error updating lock state:', error);
    res.status(500).json({ message: 'Failed to update lock state', error: error.message });
  }
});