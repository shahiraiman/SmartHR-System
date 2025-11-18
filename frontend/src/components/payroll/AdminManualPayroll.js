import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import {
  Container,
  Paper,
  Typography,
  Grid,
  TextField,
  Button,
  Alert,
  Box,
  Divider,
  InputAdornment
} from '@mui/material';
import { Chip } from '@mui/material';
import AuthContext from '../../context/auth/authContext';
import { useNavigate } from 'react-router-dom';

const AdminManualPayroll = ({ employeeId: employeeIdProp, initialPeriod, hideHeader = false }) => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const isAdminLike = ['admin', 'hr', 'manager'].includes((user?.role || '').toLowerCase());

  const defaultPeriod = new Date().toISOString().slice(0, 7);
  const [form, setForm] = useState({
    employeeId: employeeIdProp || '',
    period: initialPeriod || defaultPeriod,
    baseSalary: '',
    allowances: '',
    overtimePay: '',
    bonus: '',
    tax: '',
    unpaidLeave: '',
    fixed: '',
    notes: ''
  });

  useEffect(() => {
    if (employeeIdProp) {
      setForm((prev) => ({ ...prev, employeeId: employeeIdProp }));
    }
  }, [employeeIdProp]);

  useEffect(() => {
    if (initialPeriod) {
      setForm((prev) => ({ ...prev, period: initialPeriod }));
    }
  }, [initialPeriod]);

  // Fetch real employee details when an ID is provided
  useEffect(() => {
    if (!employeeIdProp) return;
    (async () => {
      try {
        // Use relative path so the frontend proxy routes to backend (port 5001)
        const res = await axios.get(`/api/employees/${employeeIdProp}`);
        setEmployee(res.data);
      } catch (err) {
        console.warn('Failed to load employee details:', err.response?.data?.msg || err.message);
      }
    })();
  }, [employeeIdProp]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [payslip, setPayslip] = useState(null);
  const [employee, setEmployee] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toNumberOrNull = (v) => {
    if (v === '' || v === null || v === undefined) return undefined;
    const n = Number(v);
    return Number.isNaN(n) ? undefined : n;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setPayslip(null);

    if (!form.employeeId || !form.period) {
      setError('Employee ID and Period are required.');
      return;
    }

    setSubmitting(true);
    try {
      // Use relative path so CRA proxy forwards to backend
      const url = '/api/payroll/manual';
      const payload = {
        employeeId: form.employeeId.trim(),
        pay_period: form.period.trim(),
        components: {
          base_salary: toNumberOrNull(form.baseSalary),
          allowances: toNumberOrNull(form.allowances),
          overtime_pay: toNumberOrNull(form.overtimePay),
          bonus: toNumberOrNull(form.bonus),
          tax: toNumberOrNull(form.tax),
          unpaid_leave: toNumberOrNull(form.unpaidLeave),
          fixed: toNumberOrNull(form.fixed)
        },
        lock: true,
        notes: form.notes?.trim() || undefined
      };

      const res = await axios.post(url, payload);
      setSuccess('Manual payslip set successfully.');
      setPayslip(res.data?.payslip || null);
      // Redirect to payslips page with employee and period for immediate view
      const targetEmp = form.employeeId.trim();
      const targetPeriod = form.period.trim();
      navigate(`/payslips?employee=${encodeURIComponent(targetEmp)}&period=${encodeURIComponent(targetPeriod)}&source=manual`, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.msg || err.message || 'Failed to set manual payslip.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAdminLike) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          <Typography variant="h6">Access Denied</Typography>
          <Typography>
            You need Admin/HR/Manager privileges to override payroll.
          </Typography>
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        {!hideHeader && (
          <>
            <Typography variant="h5" sx={{ mb: 2, fontWeight: 700 }}>
              Manual Payroll Override
            </Typography>
            <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
              Set exact pay components for a specific employee and pay period. Use this when computed payroll data is not applicable.
            </Typography>
          </>
        )}

        {employee && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {employee.name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {employee.email}
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Chip label={(employee.role || 'employee').toUpperCase()} size="small" color="primary" sx={{ mr: 1 }} />
              {employee.department && <Chip label={employee.department} size="small" sx={{ mr: 1 }} />}
              {employee.position && <Chip label={employee.position} size="small" />}
            </Box>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>
        )}

        <Box component="form" onSubmit={onSubmit}>
          <Grid container spacing={2}>
            {!employeeIdProp && (
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Employee ID"
                  name="employeeId"
                  value={form.employeeId}
                  onChange={handleChange}
                  fullWidth
                  required
                />
              </Grid>
            )}
            {employeeIdProp && (
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Employee ID"
                  value={form.employeeId}
                  fullWidth
                  disabled
                />
              </Grid>
            )}
            <Grid item xs={12} sm={6}>
              <TextField
                label="Pay Period (YYYY-MM)"
                name="period"
                value={form.period}
                onChange={handleChange}
                fullWidth
                required
                type="month"
                InputLabelProps={{ shrink: true }}
                helperText="Select month and year"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Base Salary"
                name="baseSalary"
                value={form.baseSalary}
                onChange={handleChange}
                fullWidth
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">RM</InputAdornment>
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Allowances"
                name="allowances"
                value={form.allowances}
                onChange={handleChange}
                fullWidth
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">RM</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Overtime Pay"
                name="overtimePay"
                value={form.overtimePay}
                onChange={handleChange}
                fullWidth
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">RM</InputAdornment>
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Bonus"
                name="bonus"
                value={form.bonus}
                onChange={handleChange}
                fullWidth
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">RM</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Tax"
                name="tax"
                value={form.tax}
                onChange={handleChange}
                fullWidth
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">RM</InputAdornment>
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Unpaid Leave"
                name="unpaidLeave"
                value={form.unpaidLeave}
                onChange={handleChange}
                fullWidth
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">RM</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Fixed Deductions"
                name="fixed"
                value={form.fixed}
                onChange={handleChange}
                fullWidth
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">RM</InputAdornment>
                }}
              />
            </Grid>
            {/* Lock toggle removed; payslips are locked automatically after override */}

            <Grid item xs={12}>
              <TextField
                label="Notes"
                name="notes"
                value={form.notes}
                onChange={handleChange}
                fullWidth
                multiline
                minRows={2}
              />
            </Grid>

            <Grid item xs={12}>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Set Manual Payslip'}
              </Button>
            </Grid>
          </Grid>
        </Box>

        {/* Result details removed per request; redirect shows it on Payslips page */}
      </Paper>
    </Container>
  );
};

export default AdminManualPayroll;