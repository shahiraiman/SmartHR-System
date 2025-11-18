import React from 'react';
import { Container, Typography, Paper, Box, Divider } from '@mui/material';
import { useParams } from 'react-router-dom';
import AdminManualPayroll from '../payroll/AdminManualPayroll';

const EmployeeDetail = () => {
  const { id } = useParams();
  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Employee Details
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          Employee ID: {id}
        </Typography>
        <Divider sx={{ my: 2 }} />
        <AdminManualPayroll employeeId={id} hideHeader={true} />
      </Paper>
    </Container>
  );
};

export default EmployeeDetail;