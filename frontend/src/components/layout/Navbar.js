import React, { useContext } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Chip,
  Divider
} from '@mui/material';
import {
  AccountCircle,
  Dashboard,
  People,
  Receipt,
  EventNote,
  AttachMoney,
  Help,
  Login,
  PersonAdd,
  Settings,
  Logout
} from '@mui/icons-material';
import AuthContext from '../../context/auth/authContext';

const Navbar = () => {
  const authContext = useContext(AuthContext);
  const { isAuthenticated, logout, user } = authContext;
  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const onLogout = () => {
    logout();
    handleClose();
  };

  // Role-based navigation (Admin vs Employee)
  const role = (user?.role || '').toLowerCase();
  const isAdmin = ['admin', 'hr', 'manager'].includes(role);

  const linkSx = { 
    mr: 1, 
    color: '#667eea',
    fontWeight: 600,
    borderRadius: 3,
    px: 2,
    py: 1,
    minWidth: 'auto',
    '&:hover': {
      backgroundColor: 'rgba(102, 126, 234, 0.08)',
      transform: 'translateY(-1px)'
    }
  };

  const adminLinks = (
    <>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/employees"
        startIcon={<People />}
      >
        Employees
      </Button>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/payslips?source=manual"
        startIcon={<Receipt />}
      >
        Payslips
      </Button>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/leaves"
        startIcon={<EventNote />}
      >
        Leaves
      </Button>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/expenses"
        startIcon={<AttachMoney />}
      >
        Expenses
      </Button>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/faq"
        startIcon={<Help />}
      >
        FAQ
      </Button>
    </>
  );

  const employeeLinks = (
    <>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/payslips?source=manual"
        startIcon={<Receipt />}
      >
        Payslips
      </Button>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/leaves"
        startIcon={<EventNote />}
      >
        Leaves
      </Button>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/expenses"
        startIcon={<AttachMoney />}
      >
        Expenses
      </Button>
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/faq"
        startIcon={<Help />}
      >
        FAQ
      </Button>
    </>
  );

  const authLinks = (
    <>
      {isAdmin ? adminLinks : employeeLinks}
      <Box sx={{ flexGrow: 1 }} />
      {user && (
        <>
          <Chip 
            label={isAdmin ? 'Admin' : 'Employee'} 
            size="small" 
            color="primary" 
            sx={{ mr: 2, fontWeight: 600 }}
          />
          <Box sx={{ display: 'flex', alignItems: 'center', mr: 1 }}>
            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleMenu}
              sx={{ 
                p: 0.5,
                '&:hover': {
                  backgroundColor: 'rgba(102, 126, 234, 0.08)'
                }
              }}
            >
              <Avatar 
                sx={{ 
                  width: 40, 
                  height: 40, 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  fontWeight: 700,
                  fontSize: '1rem'
                }}
              >
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </Avatar>
              <Typography 
                variant="body1" 
                sx={{ 
                  ml: 1.5, 
                  color: '#1f2937', 
                  fontWeight: 600,
                  display: { xs: 'none', sm: 'block' }
                }}
              >
                {user.name}
              </Typography>
            </IconButton>
          </Box>
          <Menu
            id="menu-appbar"
            anchorEl={anchorEl}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            keepMounted
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            open={Boolean(anchorEl)}
            onClose={handleClose}
            PaperProps={{
              sx: {
                borderRadius: 3,
                mt: 1,
                minWidth: 200,
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)'
              }
            }}
          >
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1f2937' }}>
                {user.name}
              </Typography>
              <Typography variant="body2" sx={{ color: '#6b7280', fontSize: '0.8rem' }}>
                {user.email}
              </Typography>
            </Box>
            <MenuItem 
              onClick={handleClose} 
              component={RouterLink} 
              to="/profile"
              sx={{ py: 1.5, '&:hover': { backgroundColor: 'rgba(102, 126, 234, 0.04)' } }}
            >
              <Settings sx={{ mr: 2, fontSize: '1.2rem' }} />
              Profile Settings
            </MenuItem>
            <Divider />
            <MenuItem 
              onClick={onLogout}
              sx={{ 
                py: 1.5, 
                color: '#ef4444',
                '&:hover': { backgroundColor: 'rgba(239, 68, 68, 0.04)' }
              }}
            >
              <Logout sx={{ mr: 2, fontSize: '1.2rem' }} />
              Sign Out
            </MenuItem>
          </Menu>
        </>
      )}
    </>
  );

  const guestLinks = (
    <>
      <Box sx={{ flexGrow: 1 }} />
      <Button 
        variant="text" 
        sx={linkSx} 
        component={RouterLink} 
        to="/faq"
        startIcon={<Help />}
      >
        FAQ
      </Button>
      <Button 
        variant="text" 
        sx={{
          ...linkSx,
          mr: 2
        }} 
        component={RouterLink} 
        to="/login"
        startIcon={<Login />}
      >
        Login
      </Button>
      <Button 
        variant="contained" 
        component={RouterLink} 
        to="/register"
        startIcon={<PersonAdd />}
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontWeight: 600,
          px: 3,
          py: 1.2,
          borderRadius: 3,
          boxShadow: '0 8px 16px rgba(102, 126, 234, 0.3)',
          '&:hover': {
            background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
            transform: 'translateY(-1px)',
            boxShadow: '0 12px 24px rgba(102, 126, 234, 0.4)'
          }
        }}
      >
        Register
      </Button>
    </>
  );

  return (
    <AppBar position="sticky" color="transparent" elevation={0} sx={{
      backdropFilter: 'blur(8px)',
      bgcolor: 'background.paper',
      borderBottom: '1px solid',
      borderColor: 'divider',
    }}>
      <Toolbar>
        <Typography
          variant="h6"
          component={RouterLink}
          to="/dashboard"
          sx={{ textDecoration: 'none', color: 'primary.main', fontWeight: 700, mr: 3 }}
        >
          HR System
        </Typography>
        {isAuthenticated ? authLinks : guestLinks}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;