const Employee = require('../models/Employee');
const Timesheet = require('../models/Timesheet');
const Policy = require('../models/Policy');
const Payslip = require('../models/Payslip');

function monthYearFromPeriod(pay_period) {
  const [yearStr, monthStr] = pay_period.split('-');
  return { year: parseInt(yearStr, 10), month: parseInt(monthStr, 10) };
}

function sumAllowances(allowancesObj) {
  if (!allowancesObj) return 0;
  return Object.values(allowancesObj).reduce((acc, v) => acc + Number(v || 0), 0);
}

function getOvertimeRate(policyRules) {
  if (!policyRules) return 1.5; // default
  return Number(policyRules.rate || 1.5);
}

function computeTaxFromPolicy(gross, taxPolicyRules) {
  if (!taxPolicyRules) return 0;
  const { brackets = [], flat_rate } = taxPolicyRules;
  let tax = 0;
  if (Array.isArray(brackets) && brackets.length > 0) {
    let remaining = gross;
    let prevCap = 0;
    for (const bracket of brackets) {
      const cap = bracket.up_to ?? Infinity;
      const rate = Number(bracket.rate || 0);
      const taxable = Math.max(Math.min(remaining, cap - prevCap), 0);
      tax += taxable * rate;
      remaining -= taxable;
      prevCap = cap;
      if (remaining <= 0) break;
    }
    if (remaining > 0 && brackets.length > 0) {
      const lastRate = Number(brackets[brackets.length - 1].rate || 0);
      tax += remaining * lastRate;
    }
  } else if (flat_rate != null) {
    tax = gross * Number(flat_rate);
  }
  return tax;
}

function calculateHourlyRate(baseSalaryMonthly) {
  const workingDaysPerMonth = 22;
  const hoursPerDay = 8;
  return Number(baseSalaryMonthly) / (workingDaysPerMonth * hoursPerDay);
}

async function runPayroll(pay_period) {
  const { month, year } = monthYearFromPeriod(pay_period);

  const [taxPolicy, overtimePolicy] = await Promise.all([
    Policy.findOne({ policy_type: 'TAX' }).lean(),
    Policy.findOne({ policy_type: 'OVERTIME' }).lean()
  ]);

  const overtimeRate = getOvertimeRate(overtimePolicy?.rules);

  const employees = await Employee.find({ active: true }).populate('user').lean();

  const results = [];
  for (const emp of employees) {
    const baseSalary = Number(emp.compensation?.base_salary || 0);
    const allowancesTotal = sumAllowances(emp.compensation?.allowances || {});

    const timesheet = await Timesheet.findOne({ employee: emp.user?._id, pay_period }).lean();
    const overtimeHours = Number(timesheet?.overtime_hours || 0);
    const unpaidLeaveDays = Number(timesheet?.unpaid_leave_days || 0);

    const hourlyRate = calculateHourlyRate(baseSalary);
    const overtimePay = overtimeHours * hourlyRate * overtimeRate;

    const unpaidLeaveDeduction = (baseSalary / 22) * unpaidLeaveDays; // simple per-day deduction

    const earnings_breakdown = {
      base_salary: baseSalary,
      allowances: allowancesTotal,
      overtime_pay: overtimePay,
      bonus: 0
    };

    const gross_earnings = baseSalary + allowancesTotal + overtimePay;

    const tax = computeTaxFromPolicy(gross_earnings, taxPolicy?.rules);
    const fixedDeductions = 0;
    const deductions_breakdown = {
      tax,
      unpaid_leave: unpaidLeaveDeduction,
      fixed: fixedDeductions
    };
    const total_deductions = tax + unpaidLeaveDeduction + fixedDeductions;
    const net_pay = gross_earnings - total_deductions;

    const payslipDoc = new Payslip({
      employee: emp.user?._id,
      pay_period,
      month,
      year,
      basicSalary: baseSalary,
      allowances: allowancesTotal,
      overtime: overtimePay,
      bonus: 0,
      deductions: unpaidLeaveDeduction + fixedDeductions,
      tax,
      netSalary: net_pay,
      earnings_breakdown,
      deductions_breakdown,
      gross_earnings,
      total_deductions,
      net_pay,
      status: 'approved'
    });
    const saved = await payslipDoc.save();
    results.push(saved);
  }

  return results;
}

module.exports = { runPayroll };