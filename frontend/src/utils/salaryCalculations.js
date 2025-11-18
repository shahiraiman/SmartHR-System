// Salary Calculation Utilities for Payslip Management System

/**
 * Calculate gross salary based on base pay, allowances, and overtime
 * @param {Object} salaryComponents - Object containing salary components
 * @returns {number} - Gross salary amount
 */
export const calculateGrossSalary = (salaryComponents) => {
  const {
    basicSalary = 0,
    allowances = {},
    overtimeHours = 0,
    overtimeRate = 0
  } = salaryComponents;

  // Calculate total allowances
  const totalAllowances = Object.values(allowances).reduce((sum, amount) => sum + (amount || 0), 0);
  
  // Calculate overtime pay
  const overtimePay = overtimeHours * overtimeRate;
  
  return basicSalary + totalAllowances + overtimePay;
};

/**
 * Calculate total deductions including tax, EPF, SOCSO, and other deductions
 * @param {Object} deductionData - Object containing deduction information
 * @returns {Object} - Breakdown of all deductions
 */
export const calculateDeductions = (deductionData) => {
  const {
    grossSalary = 0,
    taxRate = 0.1, // 10% default tax rate
    epfRate = 0.11, // 11% EPF contribution
    socsoRate = 0.005, // 0.5% SOCSO contribution
    unpaidLeaveDays = 0,
    dailyRate = 0,
    otherDeductions = {}
  } = deductionData;

  // Calculate individual deductions
  const tax = grossSalary * taxRate;
  const epf = grossSalary * epfRate;
  const socso = grossSalary * socsoRate;
  const unpaidLeaveDeduction = unpaidLeaveDays * dailyRate;
  
  // Calculate total other deductions
  const totalOtherDeductions = Object.values(otherDeductions).reduce((sum, amount) => sum + (amount || 0), 0);
  
  const deductionBreakdown = {
    tax: Math.round(tax * 100) / 100,
    epf: Math.round(epf * 100) / 100,
    socso: Math.round(socso * 100) / 100,
    unpaidLeave: Math.round(unpaidLeaveDeduction * 100) / 100,
    other: totalOtherDeductions,
    total: Math.round((tax + epf + socso + unpaidLeaveDeduction + totalOtherDeductions) * 100) / 100
  };

  return deductionBreakdown;
};

/**
 * Calculate net salary using the formula:
 * Net Salary = (Basic Salary + Allowances + Overtime) - (Tax + Deductions + Absence Penalty)
 * @param {Object} payrollData - Complete payroll data
 * @returns {Object} - Complete salary breakdown
 */
export const calculateNetSalary = (payrollData) => {
  const {
    basicSalary = 0,
    allowances = {},
    overtimeHours = 0,
    overtimeRate = 0,
    taxRate = 0.1,
    epfRate = 0.11,
    socsoRate = 0.005,
    unpaidLeaveDays = 0,
    dailyRate = 0,
    otherDeductions = {}
  } = payrollData;

  // Calculate gross salary
  const grossSalary = calculateGrossSalary({
    basicSalary,
    allowances,
    overtimeHours,
    overtimeRate
  });

  // Calculate deductions
  const deductions = calculateDeductions({
    grossSalary,
    taxRate,
    epfRate,
    socsoRate,
    unpaidLeaveDays,
    dailyRate,
    otherDeductions
  });

  // Calculate net salary
  const netSalary = Math.round((grossSalary - deductions.total) * 100) / 100;

  return {
    basicSalary,
    allowances,
    overtimePay: overtimeHours * overtimeRate,
    grossSalary: Math.round(grossSalary * 100) / 100,
    deductions,
    netSalary: Math.max(0, netSalary) // Ensure net salary is not negative
  };
};

/**
 * Generate a unique payslip ID
 * @param {string} employeeId - Employee ID
 * @param {number} month - Month (1-12)
 * @param {number} year - Year
 * @returns {string} - Unique payslip ID
 */
export const generatePayslipId = (employeeId, month, year) => {
  const monthStr = month.toString().padStart(2, '0');
  const timestamp = Date.now().toString().slice(-4);
  return `PAY-${employeeId}-${year}${monthStr}-${timestamp}`;
};

/**
 * Generate blockchain hash simulation for payslip
 * @param {Object} payslipData - Payslip data
 * @returns {string} - Simulated blockchain hash
 */
export const generateBlockchainHash = (payslipData) => {
  const dataString = JSON.stringify(payslipData);
  let hash = 0;
  for (let i = 0; i < dataString.length; i++) {
    const char = dataString.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return `0x${Math.abs(hash).toString(16).padStart(16, '0')}`;
};

/**
 * Mock employee data with comprehensive salary structures
 */
export const mockEmployeeData = [
  {
    id: 'EMP001',
    name: 'John Doe',
    email: 'john.doe@company.com',
    department: 'Engineering',
    position: 'Senior Developer',
    basicSalary: 8000,
    allowances: {
      transport: 500,
      meal: 300,
      housing: 1200
    },
    overtimeRate: 50,
    dailyRate: 266.67, // basicSalary / 30
    attendanceData: {
      workingDays: 22,
      presentDays: 21,
      overtimeHours: 8,
      unpaidLeaveDays: 1
    }
  },
  {
    id: 'EMP002',
    name: 'Jane Smith',
    email: 'jane.smith@company.com',
    department: 'Marketing',
    position: 'Marketing Manager',
    basicSalary: 7500,
    allowances: {
      transport: 400,
      meal: 300,
      communication: 200
    },
    overtimeRate: 45,
    dailyRate: 250,
    attendanceData: {
      workingDays: 22,
      presentDays: 22,
      overtimeHours: 4,
      unpaidLeaveDays: 0
    }
  },
  {
    id: 'EMP003',
    name: 'Mike Johnson',
    email: 'mike.johnson@company.com',
    department: 'Sales',
    position: 'Sales Executive',
    basicSalary: 5500,
    allowances: {
      transport: 600,
      meal: 250,
      commission: 800
    },
    overtimeRate: 35,
    dailyRate: 183.33,
    attendanceData: {
      workingDays: 22,
      presentDays: 20,
      overtimeHours: 12,
      unpaidLeaveDays: 2
    }
  },
  {
    id: 'EMP004',
    name: 'Sarah Wilson',
    email: 'sarah.wilson@company.com',
    department: 'HR',
    position: 'HR Specialist',
    basicSalary: 6000,
    allowances: {
      transport: 350,
      meal: 300,
      professional: 150
    },
    overtimeRate: 40,
    dailyRate: 200,
    attendanceData: {
      workingDays: 22,
      presentDays: 22,
      overtimeHours: 2,
      unpaidLeaveDays: 0
    }
  },
  {
    id: 'EMP005',
    name: 'David Brown',
    email: 'david.brown@company.com',
    department: 'Finance',
    position: 'Financial Analyst',
    basicSalary: 7000,
    allowances: {
      transport: 400,
      meal: 300,
      certification: 200
    },
    overtimeRate: 42,
    dailyRate: 233.33,
    attendanceData: {
      workingDays: 22,
      presentDays: 21,
      overtimeHours: 6,
      unpaidLeaveDays: 1
    }
  }
];

/**
 * Generate comprehensive payslip data for an employee
 * @param {Object} employee - Employee data
 * @param {number} month - Month (1-12)
 * @param {number} year - Year
 * @returns {Object} - Complete payslip data
 */
export const generatePayslipData = (employee, month, year) => {
  const payrollData = {
    basicSalary: employee.basicSalary,
    allowances: employee.allowances,
    overtimeHours: employee.attendanceData.overtimeHours,
    overtimeRate: employee.overtimeRate,
    unpaidLeaveDays: employee.attendanceData.unpaidLeaveDays,
    dailyRate: employee.dailyRate,
    otherDeductions: {
      insurance: 50,
      uniform: 25
    }
  };

  const salaryBreakdown = calculateNetSalary(payrollData);
  const payslipId = generatePayslipId(employee.id, month, year);
  
  const payslipData = {
    payslipId,
    employee: {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      department: employee.department,
      position: employee.position
    },
    period: {
      month,
      year,
      workingDays: employee.attendanceData.workingDays,
      presentDays: employee.attendanceData.presentDays
    },
    salary: salaryBreakdown,
    generatedDate: new Date().toISOString(),
    status: 'draft',
    blockchainVerified: false
  };

  // Generate blockchain hash
  payslipData.blockchainHash = generateBlockchainHash(payslipData);
  
  return payslipData;
};