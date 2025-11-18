import React from 'react';
import { Container, Typography, Paper } from '@mui/material';

const LeaveDetail = () => {
  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Leave Request Details
        </Typography>
        <Typography variant="body1">
          Detailed leave request view will be implemented here.
        </Typography>
      </Paper>
    </Container>
  );
};

export default LeaveDetail;