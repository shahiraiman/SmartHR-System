import React, { useContext, useEffect } from 'react';
import AuthContext from '../../context/auth/authContext';
import AdminDashboard from './AdminDashboard';
import EmployeeDashboard from './EmployeeDashboard';
import { Box, CircularProgress, Typography } from '@mui/material';

const Dashboard = () => {
  const authContext = useContext(AuthContext);
  const { loadUser, user, loading } = authContext;

  useEffect(() => {
    loadUser();
  }, []);

  if (loading || !user) {
    return (
      <Box 
        display="flex" 
        justifyContent="center" 
        alignItems="center" 
        minHeight="60vh"
        flexDirection="column"
      >
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading Dashboard...
        </Typography>
      </Box>
    );
  }

  // Route to appropriate dashboard based on user role (Admin vs Employee)
  const isAdmin = user?.role === 'admin';
  
  return isAdmin ? <AdminDashboard /> : <EmployeeDashboard />;
};

export default Dashboard;