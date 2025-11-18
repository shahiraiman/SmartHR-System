import React, { useContext, useEffect, useState } from 'react';
import { 
  Typography, 
  Paper, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  Button,
  Box,
  Chip,
  Grid,
  Alert,
  Tooltip,
  IconButton
} from '@mui/material';
import { 
  Download as DownloadIcon,
  Visibility as ViewIcon
} from '@mui/icons-material';
import AuthContext from '../../context/auth/authContext';
import AdminLayout from '../layout/AdminLayout';

import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
// Removed mock and generation utilities to keep page authentic
import { downloadPayslipPDF, previewPayslipPDF } from '../../utils/pdfGenerator';
import { io } from 'socket.io-client';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Payslips = () => {
  const authContext = useContext(AuthContext);
  const { user } = authContext;
  const navigate = useNavigate();
  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const overrideEmployeeId = query.get('employee') || null;
  const overridePeriod = query.get('period') || null; // format YYYY-MM
  const role = (user?.role || '').toLowerCase();
  const isAdminLike = ['admin', 'hr', 'manager'].includes(role);
  
  // Render employee-specific view only
  const userId = user?._id;

  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const toUiPayslip = (ps) => {
    const empObj = typeof ps.employee === 'object' ? ps.employee : null;
    const employeeId = empObj ? empObj._id : ps.employee;
    return {
      _id: ps._id || `${employeeId}-${ps.year}-${ps.month}`,
      employee: {
        id: employeeId,
        name: empObj?.name || (employeeId === userId ? user?.name || 'You' : (ps.employeeName || 'Employee')),
        department: empObj?.department || '-',
        position: empObj?.position || '-'
      },
      period: { month: ps.month, year: ps.year },
      salary: {
        basicSalary: Number(ps.basicSalary || 0),
        allowances: Number(ps.allowances || 0),
        overtime: Number(ps.overtime || 0),
        bonus: Number(ps.bonus || 0),
        deductions: Number(ps.deductions || 0),
        tax: Number(ps.tax || 0),
        grossSalary: Number(ps.basicSalary || 0) + Number(ps.allowances || 0) + Number(ps.overtime || 0) + Number(ps.bonus || 0),
        netSalary: Number(ps.netSalary || 0)
      },
      status: ps.status || 'draft',
      generatedDate: ps.createdAt || new Date().toISOString(),
      blockchainHash: ps.blockchainHash || null,
      blockchainVerified: !!ps.blockchainVerified
    };
  };

  const addNotification = (message, type = 'success') => {
    const notification = {
      id: Date.now(),
      message,
      type,
      timestamp: new Date(),
      autoHide: type !== 'error'
    };
    setNotifications(prev => [notification, ...prev.slice(0, 4)]);
    if (type !== 'error') {
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== notification.id));
      }, 5000);
    }
  };

  // Removed employee listing logic; page focuses on current user only

  const fetchPayslips = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/payslips');
      const raw = Array.isArray(res.data) ? res.data : [];
      // Only keep entries that exist in DB and have essential fields
      const validRaw = raw.filter(ps => {
        if (!ps) return false;
        const hasIdentity = !!ps.employee && !!ps.year && !!ps.month;
        const hasAmounts = (ps.basicSalary !== undefined) || (ps.netSalary !== undefined) || (ps.allowances !== undefined) || (ps.deductions !== undefined);
        return hasIdentity && hasAmounts;
      });
      const list = validRaw.map(ps => toUiPayslip(ps));
      const employeeMatches = list.filter(ps => {
        const id = ps.employee?.id;
        const target = overrideEmployeeId || (isAdminLike ? null : userId);
        return target ? id === target : true;
      });

      let mine = employeeMatches;
      if (overridePeriod) {
        mine = mine.filter(ps => {
          const [y, m] = overridePeriod.split('-').map(Number);
          return ps.period?.year === y && ps.period?.month === m;
        });
      } else if (!isAdminLike) {
        // Employee default: show only latest payslip for self
        mine = dedupeByEmployeePeriod(employeeMatches)
          .filter(ps => (ps.employee?.id === userId))
          .slice(0, 1);
      }

      // If list is empty, try auto-sync for admin/HR by running payroll for the period.
      if (mine.length === 0) {
        const targetPeriod = overridePeriod || new Date().toISOString().slice(0, 7);
        if (isAdminLike && targetPeriod) {
          try {
            const syncRes = await axios.post('/api/payroll/run', { pay_period: targetPeriod });
            const syncedRaw = Array.isArray(syncRes.data?.results) ? syncRes.data.results : [];
            if (syncedRaw.length > 0) {
              mine = syncedRaw.map(ps => toUiPayslip(ps));
              addNotification(`Synced payslips to database for ${targetPeriod}`);
            }
          } catch (runErr) {
            console.warn('Auto payroll run failed:', runErr?.response?.data || runErr.message);
          }
        }

        // If still empty, attempt manual fallback for a specific employee
        if (mine.length === 0) {
          const targetId = overrideEmployeeId || userId;
          const fallbackPeriod = targetPeriod;
          if (targetId && fallbackPeriod) {
            try {
              const manualRes = await axios.get(`/api/payroll/employees/${targetId}/payslips`, {
                params: { period: fallbackPeriod }
              });
              if (manualRes?.data) {
                mine = [toUiPayslip(manualRes.data)];
                addNotification('Synchronized manual payslip from payroll service');
              }
            } catch (syncErr) {
              // No manual entry found or service unavailable; keep empty
              console.warn('Manual payslip sync fallback failed:', syncErr?.response?.data || syncErr.message);
            }
          }
        }
      }
      setPayslips(dedupeByEmployeePeriod(mine));
    } catch (err) {
      console.error('Failed to load payslips:', err?.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial data load
    (async () => {
      await fetchPayslips();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Socket.IO connection for real-time updates
    const token = localStorage.getItem('token');
    const socket = io(API_BASE_URL, { auth: { token } });

    socket.on('connect', () => {
      // Connected
    });

    socket.on('payslip_created', (payload) => {
      const ui = toUiPayslip(payload);
      const targetId = overrideEmployeeId || userId;
      if (targetId && ui.employee?.id !== targetId) return;
      if (overridePeriod) {
        const [y, m] = overridePeriod.split('-').map(Number);
        if (!(ui.period?.year === y && ui.period?.month === m)) return;
      }
      setPayslips(prev => dedupeByEmployeePeriod([ui, ...prev]));
      addNotification('New payslip generated');
    });

    socket.on('payslip_updated', (payload) => {
      const ui = toUiPayslip(payload);
      const targetId = overrideEmployeeId || userId;
      if (targetId && ui.employee?.id !== targetId) return;
      if (overridePeriod) {
        const [y, m] = overridePeriod.split('-').map(Number);
        if (!(ui.period?.year === y && ui.period?.month === m)) return;
      }
      setPayslips(prev => dedupeByEmployeePeriod(prev.map(p => (p._id === ui._id ? { ...p, status: ui.status, salary: ui.salary, generatedDate: ui.generatedDate || p.generatedDate } : p))));
      addNotification(`Payslip ${ui.status}`);
    });

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const monthName = (m) => {
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    return months[m - 1] || m;
  };

  const dedupeByPeriod = (list) => {
    const map = new Map();
    list.forEach(ps => {
      const key = `${ps.period?.year}-${ps.period?.month}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, ps);
        return;
      }
      const existingPaid = ['paid','approved','locked'].includes(existing.status);
      const psPaid = ['paid','approved','locked'].includes(ps.status);
      const existingDate = new Date(existing.generatedDate).getTime() || 0;
      const psDate = new Date(ps.generatedDate).getTime() || 0;
      let winner = existing;
      if (psPaid && !existingPaid) winner = ps;
      else if (!psPaid && existingPaid) winner = existing;
      else winner = psDate >= existingDate ? ps : existing;
      map.set(key, winner);
    });
    const arr = Array.from(map.values());
    arr.sort((a, b) => {
      if (a.period.year !== b.period.year) return b.period.year - a.period.year;
      if (a.period.month !== b.period.month) return b.period.month - a.period.month;
      return new Date(b.generatedDate) - new Date(a.generatedDate);
    });
    return arr;
  };

  // New: Dedupe per employee per period to support multi-employee admin view
  const dedupeByEmployeePeriod = (list) => {
    const map = new Map();
    list.forEach(ps => {
      const empId = ps.employee?.id || ps.employee;
      const key = `${empId}-${ps.period?.year}-${ps.period?.month}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, ps);
        return;
      }
      const existingPaid = ['paid','approved','locked'].includes(existing.status);
      const psPaid = ['paid','approved','locked'].includes(ps.status);
      const existingDate = new Date(existing.generatedDate).getTime() || 0;
      const psDate = new Date(ps.generatedDate).getTime() || 0;
      let winner = existing;
      if (psPaid && !existingPaid) winner = ps;
      else if (!psPaid && existingPaid) winner = existing;
      else winner = psDate >= existingDate ? ps : existing;
      map.set(key, winner);
    });
    const arr = Array.from(map.values());
    arr.sort((a, b) => {
      if (a.period.year !== b.period.year) return b.period.year - a.period.year;
      if (a.period.month !== b.period.month) return b.period.month - a.period.month;
      const an = (a.employee?.name || '').toLowerCase();
      const bn = (b.employee?.name || '').toLowerCase();
      return an.localeCompare(bn);
    });
    return arr;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': return 'success';
      case 'approved': return 'warning';
      case 'draft': return 'info';
      default: return 'default';
    }
  };

  // Removed admin status update; employees cannot approve/mark paid here

  // Removed admin generation flow





  const handleDownloadPDF = (payslip) => {
    try {
      downloadPayslipPDF(payslip);
      addNotification(`Downloaded payslip for ${payslip.employee.name}`);
    } catch (err) {
      console.error('Failed to download PDF:', err);
      addNotification('Failed to download PDF', 'error');
    }
  };

  const handlePreviewPDF = (payslip) => {
    try {
      previewPayslipPDF(payslip);
    } catch (err) {
      console.error('Failed to preview PDF:', err);
      addNotification('Failed to preview PDF', 'error');
    }
  };

  const verifyToLedger = async (payslip) => {
    try {
      const res = await axios.post(`/api/payslips/${payslip._id}/ledger/auto`);
      const updated = res.data?.payslip || res.data;
      const ui = toUiPayslip(updated);
      setPayslips(prev => prev.map(p => (p._id === ui._id ? ui : p)));
      addNotification('Payslip anchored to ledger');
    } catch (err) {
      console.error('Failed to verify to ledger:', err?.response?.data || err.message);
      addNotification('Failed to anchor payslip', 'error');
    }
  };

  // Removed blockchain anchoring; employee view focuses on preview/download only

  // Removed admin generate actions

  // Removed admin view entirely; render employee view below

  // Employee view
  // Removed aggregate counters to keep the page focused on authentic user data

  // Always render manual results view on this page; the manual form lives elsewhere

  // Title: personalize for employees
  const titleText = isAdminLike ? 'Employee Payslips' : 'Your Payslip';

  return (
    <AdminLayout title={titleText}>
      {/* Manual result page replaces Payslips permanently */}

      {/* Quick Actions removed; page focuses on manual-result view only */}

      {/* Payslips History */}
      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        <Table sx={{ minWidth: 650 }} aria-label="payslips table">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Period</TableCell>
              <TableCell align="right">Basic Salary</TableCell>
              <TableCell align="right">Allowances</TableCell>
              <TableCell align="right">Deductions</TableCell>
              <TableCell align="right">Net Salary</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {payslips.map((payslip) => (
              <TableRow key={payslip._id} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                <TableCell component="th" scope="row">
                  <Typography variant="body2" fontWeight="bold">
                    {payslip.employee?.name || user?.name}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box>
                    <Typography variant="body2" fontWeight="bold">
                      {monthName(payslip.period.month)} {payslip.period.year}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Generated: {new Date(payslip.generatedDate).toLocaleDateString()}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell align="right">
                  RM{payslip.salary.basicSalary.toLocaleString()}
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" color="success.main">
                    +RM{payslip.salary.allowances.toLocaleString()}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" color="error.main">
                    -RM{payslip.salary.deductions.toLocaleString()}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" fontWeight="bold" color="primary.main">
                    RM{payslip.salary.netSalary.toLocaleString()}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip 
                    label={payslip.status} 
                    color={getStatusColor(payslip.status)} 
                    size="small" 
                  />
                  {payslip.blockchainVerified && (
                    <Chip 
                      label="anchored" 
                      color="success" 
                      size="small" 
                      sx={{ ml: 1 }}
                    />
                  )}
                </TableCell>
              <TableCell align="right">
                <Box display="flex" gap={1}>
                    <Tooltip title="Preview PDF">
                      <IconButton 
                        size="small" 
                        onClick={() => handlePreviewPDF(payslip)}
                        color="primary"
                      >
                        <ViewIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Download PDF">
                      <IconButton 
                        size="small" 
                        onClick={() => handleDownloadPDF(payslip)}
                        color="secondary"
                      >
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                  </Tooltip>
                  {isAdminLike && !payslip.blockchainVerified && (
                    <Button size="small" variant="outlined" onClick={() => verifyToLedger(payslip)}>Verify to Ledger</Button>
                  )}
                </Box>
              </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Notifications */}
      {notifications.length > 0 && (
        <Box sx={{ mt: 2 }}>
          {notifications.slice(0, 2).map((notification) => (
            <Alert 
              key={notification.id} 
              severity={notification.type} 
              sx={{ mb: 1 }}
              onClose={() => setNotifications(prev => prev.filter(n => n.id !== notification.id))}
            >
              {notification.message}
            </Alert>
          ))}
        </Box>
      )}

      {/* Removed aggregate footer displaying Approved and Total Amount */}
    </AdminLayout>

  );
};

export default Payslips;
