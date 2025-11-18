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
  Alert
} from '@mui/material';
import axios from 'axios';
import { Link as RouterLink } from 'react-router-dom';
import AuthContext from '../../context/auth/authContext';

const Employees = () => {
  const authContext = useContext(AuthContext);
  const { user } = authContext;
  
  // Allow Admin, HR, and Manager roles to view
  const role = (user?.role || '').toLowerCase();
  const canView = role === 'admin' || role === 'hr' || role === 'manager';
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const canDelete = role === 'admin' || role === 'hr';

  const handleDelete = async (id, name) => {
    if (!canDelete) {
      window.alert('You are not authorized to delete employees.');
      return;
    }
    const ok = window.confirm(`Delete employee "${name}"? This cannot be undone.`);
    if (!ok) return;
    try {
      await axios.delete(`/api/employees/${id}`);
      setEmployees(prev => prev.filter(e => e.id !== id));
    } catch (err) {
      const msg = err?.response?.data?.msg || err?.response?.data || err.message || 'Delete failed';
      window.alert(`Failed to delete employee: ${msg}`);
      console.error('Failed to delete employee:', err);
    }
  };

  // Load real users for employee list
  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const res = await axios.get('/api/employees');
        if (!mounted) return;
        const list = (Array.isArray(res.data) ? res.data : []).map(u => ({
          id: u._id,
          name: u.name,
          email: u.email,
          department: u.department,
          position: u.position,
          role: u.role
        }));
        setEmployees(list);
      } catch (err) {
        setFetchError(err.response?.data?.msg || 'Failed to load employees');
      } finally {
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [canView]);

  // If not authorized, show access denied (after hooks to satisfy rules-of-hooks)
  if (!canView) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error">
          <Typography variant="h6">Access Denied</Typography>
          <Typography>You don't have permission to view employee management. This section is available to administrators only.</Typography>
        </Alert>
      </Container>
    );
  }

  const getRoleColor = (role) => {
    const r = (role || '').toLowerCase();
    if (r === 'admin') return 'error';
    if (r === 'hr') return 'secondary';
    if (r === 'manager') return 'warning';
    return 'default';
  };

  // Exclude Admin users from the visible list
  const visibleEmployees = employees.filter(e => (e.role || '').toLowerCase() !== 'admin');

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Employee Management
        </Typography>
      </Box>

      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }} aria-label="employees table">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Department</TableCell>
              <TableCell>Position</TableCell>
              <TableCell>Role</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Typography variant="body2" color="text.secondary">Loading employees…</Typography>
                </TableCell>
              </TableRow>
            )}
            {fetchError && !loading && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Alert severity="error">{fetchError}</Alert>
                </TableCell>
              </TableRow>
            )}
            {!loading && !fetchError && visibleEmployees.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Typography variant="body2" color="text.secondary">No employees found.</Typography>
                </TableCell>
              </TableRow>
            )}
            {!loading && !fetchError && visibleEmployees.map((employee) => (
              <TableRow key={employee.id} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                <TableCell component="th" scope="row">
                  {employee.name}
                </TableCell>
                <TableCell>{employee.email}</TableCell>
                <TableCell>{employee.department}</TableCell>
                <TableCell>{employee.position}</TableCell>
                <TableCell>
                  <Chip 
                    label={(employee.role || 'Employee').charAt(0).toUpperCase() + (employee.role || 'employee').slice(1)} 
                    color={getRoleColor(employee.role)} 
                    size="small" 
                  />
                </TableCell>
                <TableCell align="right">
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
                    <Button size="small" component={RouterLink} to={`/employees/${employee.id}`}>
                      View
                    </Button>
                    <Button size="small" color="error" disabled={!canDelete} title={canDelete ? '' : 'Only HR or Admin can delete employees'} onClick={() => handleDelete(employee.id, employee.name)}>
                      Delete
                    </Button>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
};

export default Employees;