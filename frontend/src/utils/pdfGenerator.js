// PDF Generation Utility for Payslip Management System
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Company information for payslip header
 */
const COMPANY_INFO = {
  name: 'SmartHR Solutions',
  address: '123 Business District, Kuala Lumpur, Malaysia',
  phone: '+60 3-1234 5678',
  email: 'hr@smarthr.com',
  website: 'www.smarthr.com'
};

/**
 * Format currency for display
 * @param {number} amount - Amount to format
 * @returns {string} - Formatted currency string
 */
const formatCurrency = (amount) => {
  const safe = typeof amount === 'number' && isFinite(amount) ? amount : 0;
  return `RM ${safe.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Format date for display
 * @param {string|Date} date - Date to format
 * @returns {string} - Formatted date string
 */
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-MY', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

/**
 * Get month name from number
 * @param {number} month - Month number (1-12)
 * @returns {string} - Month name
 */
const getMonthName = (month) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month - 1] || 'Unknown';
};

/**
 * Generate PDF payslip document
 * @param {Object} payslipData - Complete payslip data
 * @returns {jsPDF} - PDF document instance
 */
export const generatePayslipPDF = (payslipData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  
  // Colors
  const primaryColor = [41, 128, 185]; // Blue
  const secondaryColor = [52, 73, 94]; // Dark gray
  const lightGray = [236, 240, 241];

  // Defensive defaults
  const salary = payslipData?.salary || {};
  const allowances = salary.allowances || {};
  const deductions = salary.deductions || {};
  
  let yPosition = 20;
  
  // Header - Company Information
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(COMPANY_INFO.name, 20, 25);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(COMPANY_INFO.address, 20, 32);
  doc.text(`${COMPANY_INFO.phone} | ${COMPANY_INFO.email}`, 20, 37);
  
  // Payslip Title
  doc.setTextColor(...secondaryColor);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  yPosition = 60;
  doc.text('PAYSLIP', pageWidth / 2, yPosition, { align: 'center' });
  
  // Payslip ID and Period
  yPosition += 15;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(`Payslip ID: ${payslipData.payslipId || '-'}`, 20, yPosition);
  doc.text(`Period: ${getMonthName(payslipData.period?.month)} ${payslipData.period?.year ?? ''}`.trim(), pageWidth - 20, yPosition, { align: 'right' });
  
  // Employee Information Section
  yPosition += 20;
  doc.setFillColor(...lightGray);
  doc.rect(20, yPosition - 5, pageWidth - 40, 35, 'F');
  
  doc.setTextColor(...secondaryColor);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Employee Information', 25, yPosition + 5);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  yPosition += 15;
  
  // Employee details in two columns
  const leftColumn = 25;
  const rightColumn = pageWidth / 2 + 10;
  
  doc.text(`Name: ${payslipData.employee?.name || '-'}`, leftColumn, yPosition);
  doc.text(`Employee ID: ${payslipData.employee?.id || '-'}`, rightColumn, yPosition);
  
  yPosition += 8;
  doc.text(`Department: ${payslipData.employee?.department || '-'}`, leftColumn, yPosition);
  doc.text(`Position: ${payslipData.employee?.position || '-'}`, rightColumn, yPosition);
  
  yPosition += 8;
  doc.text(`Email: ${payslipData.employee?.email || '-'}`, leftColumn, yPosition);
  doc.text(`Generated: ${formatDate(payslipData.generatedDate || new Date())}`, rightColumn, yPosition);
  
  // Attendance Information
  yPosition += 20;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Attendance Summary', 20, yPosition);
  
  yPosition += 10;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Working Days: ${payslipData.period?.workingDays ?? '-'}`, leftColumn, yPosition);
  doc.text(`Present Days: ${payslipData.period?.presentDays ?? '-'}`, rightColumn, yPosition);
  
  // Salary Breakdown Table
  yPosition += 20;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Salary Breakdown', 20, yPosition);
  
  yPosition += 10;
  
  // Earnings Table
  const earningsData = [
    ['Basic Salary', formatCurrency(salary.basicSalary)],
    ['Transport Allowance', formatCurrency(allowances.transport || 0)],
    ['Meal Allowance', formatCurrency(allowances.meal || 0)],
    ['Housing Allowance', formatCurrency(allowances.housing || 0)],
    ['Other Allowances', formatCurrency(
      Object.entries(allowances)
        .filter(([key]) => !['transport', 'meal', 'housing'].includes(key))
        .reduce((sum, [, value]) => sum + (typeof value === 'number' ? value : 0), 0)
    )],
    ['Overtime Pay', formatCurrency(salary.overtimePay || 0)]
  ];
  
  autoTable(doc, {
    startY: yPosition,
    head: [['Earnings', 'Amount']],
    body: earningsData,
    theme: 'grid',
    headStyles: { fillColor: primaryColor, textColor: 255 },
    columnStyles: { 1: { halign: 'right' } },
    margin: { left: 20, right: pageWidth / 2 + 5 }
  });
  
  // Deductions Table
  const deductionsData = [
    ['Income Tax', formatCurrency(deductions.tax)],
    ['EPF Contribution', formatCurrency(deductions.epf)],
    ['SOCSO Contribution', formatCurrency(deductions.socso)],
    ['Unpaid Leave', formatCurrency(deductions.unpaidLeave)],
    ['Insurance', formatCurrency(deductions.other || 0)]
  ];
  
  autoTable(doc, {
    startY: yPosition,
    head: [['Deductions', 'Amount']],
    body: deductionsData,
    theme: 'grid',
    headStyles: { fillColor: [231, 76, 60], textColor: 255 },
    columnStyles: { 1: { halign: 'right' } },
    margin: { left: pageWidth / 2 + 5, right: 20 }
  });
  
  // Summary Section
  const finalY = Math.max(doc.lastAutoTable?.finalY || yPosition + 80, yPosition + 80);
  yPosition = finalY + 20;
  
  // Summary box
  doc.setFillColor(...lightGray);
  doc.rect(20, yPosition - 5, pageWidth - 40, 40, 'F');
  
  doc.setTextColor(...secondaryColor);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Salary Summary', 25, yPosition + 8);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  yPosition += 18;
  
  doc.text(`Gross Salary: ${formatCurrency(salary.grossSalary)}`, leftColumn, yPosition);
  doc.text(`Total Deductions: ${formatCurrency(deductions.total)}`, rightColumn, yPosition);
  
  yPosition += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`Net Salary: ${formatCurrency(salary.netSalary)}`, leftColumn, yPosition);
  
  // Blockchain Verification Section
  yPosition += 25;
  doc.setFillColor(payslipData.blockchainVerified ? [46, 204, 113] : [241, 196, 15]);
  doc.rect(20, yPosition - 5, pageWidth - 40, 25, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Blockchain Verification', 25, yPosition + 5);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  yPosition += 12;
  
  const verificationStatus = payslipData.blockchainVerified ? '✓ Verified on Blockchain' : '⏳ Pending Blockchain Verification';
  doc.text(`Status: ${verificationStatus}`, 25, yPosition);
  doc.text(`Hash: ${payslipData.blockchainHash || '-'}`, 25, yPosition + 7);
  
  // Footer
  yPosition = pageHeight - 30;
  doc.setTextColor(...secondaryColor);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('This is a computer-generated payslip and does not require a signature.', pageWidth / 2, yPosition, { align: 'center' });
  doc.text(`Generated on ${formatDate(new Date())} | ${COMPANY_INFO.website}`, pageWidth / 2, yPosition + 8, { align: 'center' });
  
  return doc;
};

/**
 * Download payslip as PDF
 * @param {Object} payslipData - Complete payslip data
 * @param {string} filename - Optional filename (defaults to generated name)
 */
export const downloadPayslipPDF = (payslipData, filename) => {
  const doc = generatePayslipPDF(payslipData);
  const defaultFilename = `Payslip_${(payslipData.employee?.name || 'Employee').replace(/\s+/g, '_')}_${getMonthName(payslipData.period?.month)}_${payslipData.period?.year ?? ''}.pdf`;
  doc.save(filename || defaultFilename);
};

/**
 * Preview payslip PDF in new window
 * @param {Object} payslipData - Complete payslip data
 */
export const previewPayslipPDF = (payslipData) => {
  const doc = generatePayslipPDF(payslipData);
  const pdfBlob = doc.output('blob');
  const pdfUrl = URL.createObjectURL(pdfBlob);
  window.open(pdfUrl, '_blank');
};