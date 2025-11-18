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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  InputAdornment
} from '@mui/material';
import AuthContext from '../../context/auth/authContext';
import axios from 'axios';
import AdminLayout from '../layout/AdminLayout';

const Expenses = () => {
  const authContext = useContext(AuthContext);
  const { user } = authContext;

  const isAdmin = user?.role === 'admin';
  const [expenses, setExpenses] = useState([]);
  const [employeeNames, setEmployeeNames] = useState({});

  // Form state for creating expense claim (employee)
  const [form, setForm] = useState({ category: '', amount: '', description: '', attachment: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchExpenses = async () => {
    try {
      const res = await axios.get('/api/expenses');
      setExpenses(res.data || []);
    } catch (err) {
      console.error('Failed to load expenses:', err?.response?.data || err.message);
    }
  };

  // Fetch employee names to resolve IDs -> names
  const fetchEmployeeNames = async () => {
    try {
      const res = await axios.get('/api/employees');
      const list = Array.isArray(res.data) ? res.data : [];
      const map = {};
      list.forEach(e => {
        const id = e?._id || e?.id;
        const name = e?.name;
        if (id && name) map[id] = name;
      });
      setEmployeeNames(map);
    } catch (err) {
      console.error('Failed to load employees:', err?.response?.data || err.message);
    }
  };

  useEffect(() => {
    // Load expenses and employee names together so names are available for display
    Promise.all([fetchEmployeeNames(), fetchExpenses()]).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'success';
      case 'pending': return 'warning';
      case 'rejected': return 'error';
      case 'paid': return 'info';
      default: return 'default';
    }
  };

  // Resolve an employee name for an expense entry. If not found, return null.
  const resolveEmployeeName = (exp, useUserFallback = false) => {
    if (!exp) return null;
    if (typeof exp.employee === 'object') {
      const n = exp.employee?.name;
      return n && String(n).trim() ? n : null;
    }
    const id = exp.employee;
    const fromMap = id ? employeeNames[id] : undefined;
    const name = fromMap || exp.employeeName || (useUserFallback ? user?.name : undefined);
    return name && String(name).trim() ? name : null;
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm(prev => ({ ...prev, attachment: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const submitClaim = async () => {
    setSubmitting(true);
    try {
      const payload = { category: form.category, amount: Number(form.amount), attachment: form.attachment, notes: form.description };
      await axios.post('/api/expenses', payload, { headers: { 'Content-Type': 'application/json' } });
      setForm({ category: '', amount: '', description: '', attachment: '' });
      await fetchExpenses();
    } catch (err) {
      console.error('Failed to submit expense:', err?.response?.data || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axios.put(`/api/expenses/${id}`, { status }, { headers: { 'Content-Type': 'application/json' } });
      await fetchExpenses();
    } catch (err) {
      console.error('Failed to update expense:', err?.response?.data || err.message);
    }
  };

  const autoLedger = async (id) => {
    try {
      const res = await axios.post(`/api/expenses/${id}/ledger/auto`);
      await fetchExpenses();
    } catch (err) {
      console.error('Failed to anchor expense:', err?.response?.data || err.message);
    }
  };
  
  // Add: allow employee to delete own pending expense claim
  const deleteExpense = async (id) => {
    try {
      const ok = window.confirm('Delete this expense claim? This cannot be undone.');
      if (!ok) return;
      await axios.delete(`/api/expenses/${id}`);
      await fetchExpenses();
    } catch (err) {
      console.error('Failed to delete expense:', err?.response?.data || err.message);
    }
  };

  // For admin summary, use only rows that are visible (i.e., resolvable employee names)
  const adminVisibleExpenses = expenses.filter(e => !!resolveEmployeeName(e));
  const totalClaims = adminVisibleExpenses.reduce((sum, e) => sum + Number(e?.amount ?? 0), 0);
  const approvedTotal = adminVisibleExpenses
    .filter(e => (e.status || '').toLowerCase() === 'approved')
    .reduce((sum, e) => sum + Number(e?.amount ?? 0), 0);
  const pendingTotal = adminVisibleExpenses
    .filter(e => (e.status || '').toLowerCase() === 'pending')
    .reduce((sum, e) => sum + Number(e?.amount ?? 0), 0);

  if (isAdmin) {
    return (
      <AdminLayout title="EXPENSES CLAIM">
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 650 }} aria-label="expenses table">
            <TableHead>
              <TableRow>
                <TableCell>Employee</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="right">Approve/Reject</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {expenses.filter(exp => !!resolveEmployeeName(exp)).map((exp) => (
                <TableRow key={exp._id || exp.id} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell component="th" scope="row">
                    {resolveEmployeeName(exp)}
                  </TableCell>
                  <TableCell align="right">RM{Number(exp.amount || 0).toLocaleString()}</TableCell>
                  <TableCell>{exp.category}</TableCell>
                  <TableCell align="right">
                    <Button size="small" sx={{ mr: 1 }} component="a" href={exp.attachment || '#'} download disabled={!exp.attachment}>Download</Button>
                    {exp.status === 'pending' && (
                      <>
                        <Button size="small" color="success" sx={{ mr: 1 }} onClick={() => updateStatus(exp._id, 'approved')}>Approve</Button>
                        <Button size="small" color="error" onClick={() => updateStatus(exp._id, 'rejected')}>Reject</Button>
                      </>
                    )}
                    {exp.status === 'approved' && (
                      <Button size="small" sx={{ mr: 1 }} onClick={() => updateStatus(exp._id, 'paid')}>Mark Paid</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Paper sx={{ p: 2, mt: 3 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>EXPENSES SUMMARY:</Typography>
          <Typography>
            Total Claims: RM{totalClaims.toLocaleString()} | Approved: RM{approvedTotal.toLocaleString()} | Pending: RM{pendingTotal.toLocaleString()}
          </Typography>
        </Paper>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="EXPENSES CLAIM SUBMISSION">
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>EXPENSES CLAIM SUBMISSION:</Typography>
        <Stack direction={{ xs: 'column' }} spacing={2}>
          <FormControl fullWidth>
            <InputLabel>Category</InputLabel>
            <Select
              name="category"
              value={form.category}
              onChange={onChange}
              label="Category"
            >
              <MenuItem value="Travel">Travel</MenuItem>
              <MenuItem value="Meals">Meals</MenuItem>
              <MenuItem value="Office Supplies">Office Supplies</MenuItem>
              <MenuItem value="Transportation">Transportation</MenuItem>
              <MenuItem value="Accommodation">Accommodation</MenuItem>
              <MenuItem value="Training">Training</MenuItem>
              <MenuItem value="Equipment">Equipment</MenuItem>
              <MenuItem value="Software">Software</MenuItem>
              <MenuItem value="Marketing">Marketing</MenuItem>
              <MenuItem value="Communication">Communication</MenuItem>
              <MenuItem value="Utilities">Utilities</MenuItem>
              <MenuItem value="Other">Other</MenuItem>
            </Select>
          </FormControl>
          <TextField 
            label="Amount" 
            name="amount" 
            type="number" 
            value={form.amount} 
            onChange={onChange} 
            placeholder="0.00"
            InputProps={{
              startAdornment: <InputAdornment position="start">RM</InputAdornment>
            }}
            fullWidth 
          />
          <TextField label="Description" name="description" value={form.description} onChange={onChange} fullWidth multiline rows={4} />
          <Box display="flex" alignItems="center" gap={2}>
            <Button variant="outlined" component="label">Add File
              <input hidden type="file" onChange={onFileChange} />
            </Button>
            <Typography variant="body2" color="text.secondary">
              {form.attachment ? 'File attached' : 'No file selected'}
            </Typography>
          </Box>
          <Box>
            <Button variant="contained" onClick={submitClaim} disabled={submitting || !form.category || !form.amount}>
              Submit
            </Button>
          </Box>
        </Stack>
      </Paper>

      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }} aria-label="expenses table">
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell>Category</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Attachment</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {expenses.filter(exp => !!resolveEmployeeName(exp, true)).map((exp) => (
              <TableRow key={exp._id || exp.id} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                <TableCell component="th" scope="row">
                  {resolveEmployeeName(exp, true)}
                </TableCell>
                <TableCell>{exp.category}</TableCell>
                <TableCell align="right">RM{Number(exp?.amount ?? 0).toLocaleString()}</TableCell>
                <TableCell>
                  <Chip label={exp.status} color={getStatusColor(exp.status)} size="small" />
                </TableCell>
                <TableCell>
                  {exp.attachment ? <a href={exp.attachment} target="_blank" rel="noopener noreferrer">Attachment</a> : '-'}
                </TableCell>
                <TableCell align="right">
                  {isAdmin && (
                    <>
                      {exp.status === 'pending' && (
                        <>
                          <Button size="small" color="success" sx={{ mr: 1 }} onClick={() => updateStatus(exp._id, 'approved')}>Approve</Button>
                          <Button size="small" color="error" sx={{ mr: 1 }} onClick={() => updateStatus(exp._id, 'rejected')}>Reject</Button>
                        </>
                      )}
                      {exp.status === 'approved' && (
                        <Button size="small" sx={{ mr: 1 }} onClick={() => updateStatus(exp._id, 'paid')}>Mark Paid</Button>
                      )}
                      {!exp.ledgerEntry && (
                        <Button size="small" variant="outlined" onClick={() => autoLedger(exp._id || exp.id)}>Verify to Ledger</Button>
                      )}
                    </>
                  )}
                  {!isAdmin && (['approved','rejected'].includes((exp.status || 'pending').toLowerCase())) && (
                    <Button size="small" color="error" onClick={() => deleteExpense(exp._id || exp.id)}>Delete</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </AdminLayout>
  );
};

export default Expenses;
