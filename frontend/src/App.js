import React, { useEffect, useMemo, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import GlobalStyles from '@mui/material/GlobalStyles';
import CssBaseline from '@mui/material/CssBaseline';
import theme, { getTheme } from './theme';

// Global Styles
import './styles/animations.css';
import './styles/mobile.css';

// Components
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import Employees from './components/employees/Employees';
import EmployeeDetail from './components/employees/EmployeeDetail';
import Payslips from './components/payslips/Payslips';
import PayslipDetail from './components/payslips/PayslipDetail';
import Leaves from './components/leaves/Leaves';
import LeaveDetail from './components/leaves/LeaveDetail';
import Navbar from './components/layout/Navbar';
import PrivateRoute from './components/routing/PrivateRoute';
import Expenses from './components/expenses/Expenses';
import FAQ from './components/help/FAQ';
import ProfileSettings from './components/profile/ProfileSettings';
import AdminManualPayroll from './components/payroll/AdminManualPayroll';
import SystemSettings from './components/admin/SystemSettings';

// Context
import AuthState from './context/auth/AuthState';

function App() {
  const [mode, setMode] = useState(() => {
    try {
      const cached = localStorage.getItem('systemSettings');
      if (cached) {
        const parsed = JSON.parse(cached);
        return parsed.theme === 'dark' ? 'dark' : 'light';
      }
    } catch (_) {}
    return 'light';
  });

  useEffect(() => {
    const handler = (e) => {
      const next = e?.detail?.theme || (e?.detail?.theme === 'dark' ? 'dark' : undefined);
      if (typeof next === 'string') {
        setMode(next === 'dark' ? 'dark' : 'light');
      } else {
        // fallback: read from localStorage on update
        try {
          const cached = localStorage.getItem('systemSettings');
          if (cached) {
            const parsed = JSON.parse(cached);
            setMode(parsed.theme === 'dark' ? 'dark' : 'light');
          }
        } catch (_) {}
      }
    };
    window.addEventListener('settings:updated', handler);
    return () => window.removeEventListener('settings:updated', handler);
  }, []);

  const dynamicTheme = useMemo(() => getTheme(mode), [mode]);
  return (
    <AuthState>
      <ThemeProvider theme={dynamicTheme}>
        <CssBaseline />
        <GlobalStyles styles={(theme) => ({
          body: {
            background: theme.palette.background.default,
            color: theme.palette.text.primary,
          }
        })} />
        <div className="App">
          <Navbar />
          <Routes>
            <Route path="/" element={<Navigate to="/login" />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/employees" element={<PrivateRoute><Employees /></PrivateRoute>} />
            <Route path="/employees/:id" element={<PrivateRoute><EmployeeDetail /></PrivateRoute>} />
            <Route path="/payslips" element={<PrivateRoute><Payslips /></PrivateRoute>} />
            <Route path="/payslips/:id" element={<PrivateRoute><PayslipDetail /></PrivateRoute>} />
            <Route path="/leaves" element={<PrivateRoute><Leaves /></PrivateRoute>} />
            <Route path="/leaves/:id" element={<PrivateRoute><LeaveDetail /></PrivateRoute>} />
            <Route path="/expenses" element={<PrivateRoute><Expenses /></PrivateRoute>} />
            <Route path="/profile" element={<PrivateRoute><ProfileSettings /></PrivateRoute>} />
            <Route path="/admin/settings" element={<PrivateRoute><SystemSettings /></PrivateRoute>} />
            {/* Manual Payroll removed */}
            <Route path="/faq" element={<FAQ />} />
          </Routes>
        </div>
      </ThemeProvider>
    </AuthState>
  );
}

export default App;