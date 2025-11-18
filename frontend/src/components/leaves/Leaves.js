import React, { useContext, useEffect, useState } from 'react';
import {
  Container,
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
  TextField,
  Stack,
  MenuItem,
  Card,
  CardContent,
  Snackbar,
  Alert,
  CircularProgress
} from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import AuthContext from '../../context/auth/authContext';
import AdminLayout from '../layout/AdminLayout';
import axios from 'axios';

const Leaves = () => {
  const authContext = useContext(AuthContext);
  const { user, loadUser } = authContext;

  // Admin-like roles
  const role = (user?.role || '').toLowerCase();
  const isAdmin = ['admin', 'hr', 'manager'].includes(role);
  const LEAVE_TYPES = [
    { value: 'annual', label: 'Annual Leave' },
    { value: 'sick', label: 'Sick Leave' },
    { value: 'maternity', label: 'Maternity Leave' },
    { value: 'paternity', label: 'Paternity Leave' },
    { value: 'unpaid', label: 'Unpaid Leave' },
    { value: 'other', label: 'Other' }
  ];

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [employeeNames, setEmployeeNames] = useState({});

  const [form, setForm] = useState({ leaveType: '', startDate: '', endDate: '', reason: '', medicalCertificate: '', medicalFileName: '' });
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });

  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/leaves');
      setLeaves(res.data || []);
    } catch (err) {
      console.error('Failed to load leaves:', err?.response?.data || err.message);
      setToast({ open: true, msg: 'Failed to load leaves', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployeeNames = async () => {
    try {
      const res = await axios.get('/api/employees');
      const list = res.data || [];
      const map = {};
      list.forEach(e => {
        const id = e._id || e.id;
        if (id) map[id] = e.name || '-';
      });
      setEmployeeNames(map);
    } catch (err) {
      console.warn('Failed to load employees for names:', err?.response?.data || err.message);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        await loadUser();
      } finally {
        await Promise.all([fetchEmployeeNames(), fetchLeaves()]);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getStatusColor = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'approved': return 'success';
      case 'pending': return 'warning';
      case 'rejected': return 'error';
      default: return 'default';
    }
  };

  // Resolve an employee name for a leave entry. If not found, return null.
  const resolveEmployeeName = (leave, useUserFallback = false) => {
    if (!leave) return null;
    if (typeof leave.employee === 'object') {
      const n = leave.employee?.name;
      return n && n.trim() ? n : null;
    }
    const id = leave.employee;
    const fromMap = id ? employeeNames[id] : undefined;
    const name = fromMap || leave.employeeName || (useUserFallback ? user?.name : undefined);
    return name && String(name).trim() ? name : null;
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setForm(prev => ({ ...prev, medicalCertificate: reader.result, medicalFileName: file.name }));
    reader.readAsDataURL(file);
  };

  const submitLeave = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const start = new Date(form.startDate);
      const end = new Date(form.endDate);
      const today = new Date();
      // Normalize times to midnight for accurate date-only comparison
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        setErrorMsg('Please select valid start and end dates.');
        return;
      }
      if (start < today) {
        setErrorMsg('Start date cannot be before today.');
        return;
      }
      if (end < start) {
        setErrorMsg('End date cannot be before start date.');
        return;
      }

      const payload = { leaveType: form.leaveType, startDate: form.startDate, endDate: form.endDate, reason: form.reason, medicalCertificate: form.medicalCertificate };
      await axios.post('/api/leaves', payload, { headers: { 'Content-Type': 'application/json' } });
      setForm({ leaveType: '', startDate: '', endDate: '', reason: '', medicalCertificate: '', medicalFileName: '' });
      setToast({ open: true, msg: 'Leave request submitted', severity: 'success' });
      await fetchLeaves();
    } catch (err) {
      console.error('Failed to submit leave:', err?.response?.data || err.message);
      const msg = err?.response?.data?.msg || err.message || 'Failed to submit leave';
      setErrorMsg(msg);
      setToast({ open: true, msg, severity: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  // Open certificate reliably by converting data URL to Blob and using object URL
  const openCertificate = async (data) => {
    try {
      if (!data) return;
      // If it's a regular URL, just open it
      if (!/^data:/i.test(data)) {
        window.open(data, '_blank');
        return;
      }
      // Convert data URL to Blob via fetch (works for data: URIs)
      const res = await fetch(data);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      console.error('Failed to open certificate', e);
      alert('Unable to open the attached file. Try downloading instead.');
    }
  };

  // Download certificate as a file in browser
  const downloadCertificate = async (data) => {
    try {
      if (!data) return;
      let blob;
      let mime = '';
      if (/^data:/i.test(data)) {
        const m = data.match(/^data:([^;]+);/i);
        if (m) mime = m[1];
        const res = await fetch(data);
        blob = await res.blob();
      } else {
        const res = await fetch(data);
        blob = await res.blob();
        mime = blob?.type || '';
      }
      const extMap = {
        'application/pdf': 'pdf',
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg'
      };
      const ext = extMap[mime] || (mime.split('/')[1] || 'bin');
      const fileName = `medical-certificate.${ext}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (e) {
      console.error('Failed to download certificate', e);
      try {
        const a = document.createElement('a');
        a.href = data;
        a.download = 'medical-certificate';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch {}
      alert('Unable to download the attached file.');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axios.put(`/api/leaves/${id}`, { status }, { headers: { 'Content-Type': 'application/json' } });
      await fetchLeaves();
      setToast({ open: true, msg: `Leave ${status}`, severity: status === 'approved' ? 'success' : 'warning' });
    } catch (err) {
      console.error('Failed to update leave:', err?.response?.data || err.message);
      setToast({ open: true, msg: 'Failed to update leave', severity: 'error' });
    }
  };

  const deleteLeave = async (id) => {
    const ok = window.confirm('Delete this leave request? This cannot be undone.');
    if (!ok) return;
    try {
      await axios.delete(`/api/leaves/${id}`);
      setLeaves(prev => prev.filter(l => (l._id || l.id) !== id));
      setToast({ open: true, msg: 'Leave deleted', severity: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.msg || err?.response?.data || err.message || 'Delete failed';
      window.alert(`Failed to delete leave: ${msg}`);
      console.error('Failed to delete leave:', err);
    } finally {
      fetchLeaves();
    }
  };

  // Admin view
  if (isAdmin) {
    return (
      <AdminLayout title="LEAVE REQUESTS">
        <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
          <Table sx={{ minWidth: 650 }} aria-label="leaves table">
            <TableHead>
              <TableRow>
                <TableCell>Employee</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Start Date</TableCell>
                <TableCell>End Date</TableCell>
                <TableCell align="right">Approve/Reject</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leaves.filter(l => !!resolveEmployeeName(l)).map((leave) => (
                <TableRow key={leave._id || leave.id} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell component="th" scope="row">{resolveEmployeeName(leave)}</TableCell>
                  <TableCell>{leave.leaveType}</TableCell>
                  <TableCell>{new Date(leave.startDate).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(leave.endDate).toLocaleDateString()}</TableCell>
                  <TableCell align="right">
                    <Button size="small" sx={{ mr: 1 }} onClick={() => downloadCertificate(leave.medicalCertificate)} disabled={!leave.medicalCertificate}>
                      Download
                    </Button>
                    {(leave.status || 'pending').toLowerCase() === 'pending' && (
                      <>
                        <Button size="small" color="success" sx={{ mr: 1 }} onClick={() => updateStatus(leave._id, 'approved')}>Approve</Button>
                        <Button size="small" color="warning" sx={{ mr: 1 }} onClick={() => updateStatus(leave._id, 'rejected')}>Reject</Button>
                      </>
                    )}
                    <Button size="small" color="error" onClick={() => deleteLeave(leave._id || leave.id)}>Delete</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Snackbar open={toast.open} autoHideDuration={3000} onClose={() => setToast({ ...toast, open: false })}>
          <Alert onClose={() => setToast({ ...toast, open: false })} severity={toast.severity} sx={{ width: '100%' }}>
            {toast.msg}
          </Alert>
        </Snackbar>
      </AdminLayout>
    );
  }

  // Employee view
  return (
    <AdminLayout title="LEAVE REQUESTS">
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>Request Leave</Typography>
          <Stack spacing={2}>
            <TextField
              label="Type of Leave"
              name="leaveType"
              value={form.leaveType}
              onChange={onChange}
              select
              fullWidth
              helperText="Select the appropriate leave type"
              SelectProps={{ MenuProps: { PaperProps: { style: { maxHeight: 240 } } } }}
            >
              {LEAVE_TYPES.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </TextField>
            {(() => { const todayStr = new Date().toLocaleDateString('en-CA'); return (
              <>
                <TextField
                  label="Start Date"
                  name="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={onChange}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ min: todayStr }}
                  helperText="Start date cannot be before today"
                />
                <TextField
                  label="End Date"
                  name="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={onChange}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ min: form.startDate || todayStr }}
                  helperText="End date must be on or after the start date"
                />
              </>
            ); })()}
            <TextField label="Reason" name="reason" value={form.reason} onChange={onChange} fullWidth multiline rows={4} required />
            <Box display="flex" alignItems="center" gap={2}>
              <Button variant="outlined" startIcon={<AttachFileIcon />} component="label">
                Upload Certificate
                <input hidden type="file" onChange={onFileChange} />
              </Button>
              <Typography variant="body2" color="text.secondary">
                {form.medicalCertificate ? (form.medicalFileName || 'File attached') : 'No file selected'}
              </Typography>
            </Box>
            {errorMsg && (
              <Alert severity="error" variant="outlined">{errorMsg}</Alert>
            )}
            <Box position="relative">
              <Button
                variant="contained"
                onClick={submitLeave}
                disabled={submitting || !form.leaveType || !form.startDate || !form.endDate || !form.reason}
              >
                Submit Request
              </Button>
              {submitting && (
                <CircularProgress size={24} sx={{ position: 'absolute', top: '50%', left: '50%', mt: '-12px', ml: '-12px' }} />
              )}
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        <Table sx={{ minWidth: 650 }} aria-label="leaves table">
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell>Leave Type</TableCell>
              <TableCell>Start Date</TableCell>
              <TableCell>End Date</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <Box display="flex" justifyContent="center" py={3}>
                    <CircularProgress />
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              leaves.filter(l => !!resolveEmployeeName(l, true)).map((leave) => (
                <TableRow key={leave._id || leave.id} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell component="th" scope="row">{resolveEmployeeName(leave, true)}</TableCell>
                  <TableCell>{leave.leaveType}</TableCell>
                  <TableCell>{new Date(leave.startDate).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(leave.endDate).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Chip label={leave.status || 'pending'} color={getStatusColor(leave.status)} size="small" />
                  </TableCell>
                  <TableCell>{leave.reason || '-'}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button size="small" onClick={() => openCertificate(leave.medicalCertificate)} disabled={!leave.medicalCertificate}>Open</Button>
                      <Button size="small" onClick={() => downloadCertificate(leave.medicalCertificate)} disabled={!leave.medicalCertificate}>Download</Button>
                      <Button size="small" color="error" onClick={() => deleteLeave(leave._id || leave.id)}>Delete</Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))
          )}
          </TableBody>
        </Table>
      </TableContainer>

      <Snackbar open={toast.open} autoHideDuration={3000} onClose={() => setToast({ ...toast, open: false })}>
        <Alert onClose={() => setToast({ ...toast, open: false })} severity={toast.severity} sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </AdminLayout>
  );
};

export default Leaves;