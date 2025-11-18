import React, { useContext, useEffect, useState } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Box,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Alert,
  Avatar,
  Fade,
  Slide,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  People,
  Assignment,
  EventNote,
  TrendingUp,
  PersonAdd,
  Settings,
  Assessment,
  Notifications,
  Dashboard as DashboardIcon,
  Analytics,
  Speed,
  CheckCircle,
  Warning,
  Error,
  ReceiptLong,
  Link,
  ArrowUpward,
  ArrowDownward
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../../context/auth/authContext';
import axios from 'axios';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const authContext = useContext(AuthContext);
  const { loadUser, user } = authContext;

  const [employeesCount, setEmployeesCount] = useState(0);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [pendingActions, setPendingActions] = useState([]);
  const [ledgers, setLedgers] = useState([]);

  useEffect(() => {
    loadUser();
    const fetchStats = async () => {
      try {
        // Employees count (auth required)
        const empRes = await axios.get('/api/employees');
        const empList = Array.isArray(empRes.data) ? empRes.data : [];
        setEmployeesCount(empList.length);

        // Pending approvals = pending leaves + pending expenses
        // If there are none, this will be 0 as requested
        let pending = 0;
        try {
          const [leavesRes, expensesRes] = await Promise.all([
            axios.get('/api/leaves'),
            axios.get('/api/expenses')
          ]);
          const leaves = Array.isArray(leavesRes?.data) ? leavesRes.data : [];
          const expenses = Array.isArray(expensesRes?.data) ? expensesRes.data : [];
          pending += leaves.filter(l => (l.status || '').toLowerCase() === 'pending').length;
          pending += expenses.filter(e => (e.status || '').toLowerCase() === 'pending').length;
        } catch (innerErr) {
          // If endpoints are unavailable, default to 0
          console.warn('Pending approvals endpoints issue:', innerErr?.message || innerErr);
        }
        setPendingApprovalsCount(pending);
      } catch (err) {
        console.error('Failed to fetch admin stats:', err?.response?.data || err.message);
      }
    };
    fetchStats();
  }, []);

  // Helper: initials from a full name
  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Helper: human readable relative time
  const getRelativeTime = (isoDate) => {
    if (!isoDate) return '';
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days === 1 ? '' : 's'} ago`;
  };

  // Fetch pending leaves and expenses, combine and sort for the Pending Actions list
  useEffect(() => {
    let cancelled = false;

    const fetchPending = async () => {
      try {
        const [leavesRes, expensesRes] = await Promise.all([
          axios.get('/api/leaves'),
          axios.get('/api/expenses')
        ]);
        const leaves = Array.isArray(leavesRes?.data) ? leavesRes.data : [];
        const expenses = Array.isArray(expensesRes?.data) ? expensesRes.data : [];

        // Map leaves -> Pending Action items
        const leaveItems = leaves
          .filter(l => (l.status || '').toLowerCase() === 'pending')
          .map(l => ({
            id: `leave-${l._id}`,
            type: 'Leave Request',
            employee: l?.employee?.name || 'Unknown Employee',
            status: l.status,
            // Simple priority heuristic by leave type
            priority: ['sick', 'maternity', 'paternity'].includes((l.leaveType || '').toLowerCase()) ? 'high' : 'medium',
            avatar: getInitials(l?.employee?.name || ''),
            time: getRelativeTime(l?.createdAt),
            createdAt: l?.createdAt || Date.now()
          }));

        // Map expenses -> Pending Action items
        const expenseItems = expenses
          .filter(e => (e.status || '').toLowerCase() === 'pending')
          .map(e => ({
            id: `expense-${e._id}`,
            type: 'Expense Claim',
            employee: e?.employee?.name || 'Unknown Employee',
            status: e.status,
            // Priority heuristic by amount
            priority: (e.amount || 0) >= 1000 ? 'high' : (e.amount || 0) >= 250 ? 'medium' : 'low',
            avatar: getInitials(e?.employee?.name || ''),
            time: getRelativeTime(e?.createdAt),
            createdAt: e?.createdAt || Date.now()
          }));

        // Combine, sort by time desc, and limit to latest 10
        const combined = [...leaveItems, ...expenseItems]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 10);

        if (!cancelled) {
          setPendingActions(combined);
        }
      } catch (err) {
        console.error('Failed to fetch pending actions:', err?.response?.data || err.message);
        if (!cancelled) setPendingActions([]);
      }
    };

    fetchPending();

    // Light polling to keep list fresh
    const interval = setInterval(fetchPending, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const fetchLedgers = async () => {
      try {
        const res = await axios.get('/api/ledger', { params: { limit: 20 } });
        setLedgers(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        setLedgers([]);
      }
    };
    fetchLedgers();
    const id = setInterval(fetchLedgers, 30000);
    return () => clearInterval(id);
  }, []);

  const adminStats = [
    {
      title: 'Total Employees',
      value: String(employeesCount),
      icon: <People fontSize="large" />,
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      valueColor: '#ffffff',
      change: 'Active in system'
    },
    {
      title: 'Pending Approvals',
      value: String(pendingApprovalsCount),
      icon: <Assignment fontSize="large" />,
      color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      change: 'Leave + Expense requests'
    }
  ];

  // pendingActions now comes from live backend data (leaves + expenses)

  const quickActions = [
    {
      title: 'Manage Employees',
      icon: <People />,
      action: () => navigate('/employees'),
      color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      description: 'Go to Employees page'
    },
    {
      title: 'Manage Leaves',
      icon: <EventNote />,
      action: () => navigate('/leaves'),
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      description: 'Go to Leaves page'
    },
    {
      title: 'Manage Expenses',
      icon: <Assignment />,
      action: () => navigate('/expenses'),
      color: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      description: 'Go to Expenses page'
    },
    {
      title: 'System Settings',
      icon: <Settings />,
      action: () => navigate('/admin/settings'),
      color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      description: 'Configure system'
    }
  ];

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high': return <Error fontSize="small" />;
      case 'medium': return <Warning fontSize="small" />;
      case 'low': return <CheckCircle fontSize="small" />;
      default: return null;
    }
  };

  const getChainLabel = (c) => {
    const s = String(c || '').trim();
    if (s === '1') return 'Ethereum';
    if (s === '11155111') return 'Sepolia';
    if (s === '5') return 'Goerli';
    return s ? `Chain ${s}` : 'Unknown';
  };

  const getExplorerBase = (c) => {
    const s = String(c || '').trim();
    if (s === '11155111') return 'https://sepolia.etherscan.io/tx/';
    if (s === '1') return 'https://etherscan.io/tx/';
    return 'https://etherscan.io/tx/';
  };

  const handlePendingClick = (type) => {
    if (/leave/i.test(type)) {
      navigate('/leaves');
    } else if (/expense/i.test(type)) {
      navigate('/expenses');
    }
  };

  const handleClearPending = () => {
    setPendingActions([]);
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Fade in timeout={800}>
        <Box>
          {/* Header Section */}
          <Box sx={{ mb: 4, textAlign: 'center' }}>
            <Avatar
              sx={{
                width: 80,
                height: 80,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                mx: 'auto',
                mb: 2,
                fontSize: '2rem',
                fontWeight: 'bold'
              }}
            >
              <DashboardIcon fontSize="large" />
            </Avatar>
            <Typography 
              variant="h3"
              sx={{ 
                fontWeight: 800,
                mb: 1,
                color: '#ffffff',
                textShadow: '0 2px 8px rgba(0, 0, 0, 0.25)'
              }}
            >
              Admin Dashboard
            </Typography>
            <Typography 
              variant="h6"
              sx={{ 
                color: '#e5e7eb',
                textShadow: '0 1px 4px rgba(0, 0, 0, 0.25)'
              }}
            >
              Welcome back, {user?.name || 'Administrator'}! Here's your system overview.
            </Typography>
          </Box>

          {/* Statistics Cards */}
          <Grid container spacing={3} sx={{ mb: 4 }} justifyContent="center">
            {adminStats.map((stat, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Slide in timeout={600 + index * 200} direction="up">
                  <Card 
                    className="glass-card hover-lift"
                    sx={{ 
                      height: '100%',
                      background: 'rgba(255, 255, 255, 0.1)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: 3,
                      transition: 'all 0.3s ease',
                      cursor: 'pointer',
                      '&:hover': {
                        transform: 'translateY(-8px)',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                        background: 'rgba(255, 255, 255, 0.15)'
                      }
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Box display="flex" alignItems="center" sx={{ mb: 2 }}>
                        <Avatar
                          sx={{
                            background: stat.color,
                            width: 56,
                            height: 56,
                            color: 'white'
                          }}
                        >
                          {stat.icon}
                        </Avatar>
                      </Box>
                      <Typography 
                        gutterBottom 
                        variant="subtitle2"
                        sx={{ fontWeight: 600, color: '#ffffff', textShadow: '0 1px 3px rgba(0,0,0,0.4)' }}
                      >
                        {stat.title}
                      </Typography>
                      <Typography 
                        variant="h3" 
                        component="div"
                        sx={{ 
                          fontWeight: 700,
                          mb: 1,
                          ...(stat.valueColor
                            ? { color: stat.valueColor, textShadow: '0 1px 3px rgba(0,0,0,0.4)' }
                            : { background: stat.color, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' })
                        }}
                      >
                        {stat.value}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#ffffff', opacity: 0.95, textShadow: '0 1px 3px rgba(0,0,0,0.4)' }}>
                        {stat.change}
                      </Typography>
                    </CardContent>
                  </Card>
                </Slide>
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={3}>
          {/* Quick Actions */}
            <Grid item xs={12} md={6}>
              <Slide in timeout={1000} direction="right">
                <Paper 
                  className="glass-card"
                  sx={{ 
                    p: 3, 
                    height: '100%',
                    background: 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: 3
                  }}
                >
                  <Box display="flex" alignItems="center" sx={{ mb: 3 }}>
                    <Avatar
                      sx={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        mr: 2,
                        width: 40,
                        height: 40
                      }}
                    >
                      <Speed />
                    </Avatar>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 600,
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                      }}
                    >
                      Quick Actions
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    {quickActions.map((action, index) => (
                      <Grid item xs={6} key={index}>
                        <Tooltip title={action.description} arrow>
                          <Card
                            sx={{
                              background: 'rgba(255, 255, 255, 0.05)',
                              backdropFilter: 'blur(10px)',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              borderRadius: 2,
                              cursor: 'pointer',
                              transition: 'all 0.3s ease',
                              '&:hover': {
                                transform: 'translateY(-4px)',
                                background: 'rgba(255, 255, 255, 0.1)',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
                              }
                            }}
                            onClick={action.action}
                          >
                            <CardContent sx={{ p: 2, textAlign: 'center' }}>
                              <Avatar
                                sx={{
                                  background: action.color,
                                  mx: 'auto',
                                  mb: 1,
                                  width: 48,
                                  height: 48
                                }}
                              >
                                {action.icon}
                              </Avatar>
                              <Typography 
                                variant="subtitle2" 
                                sx={{ 
                                  fontWeight: 600,
                                  color: 'text.primary'
                                }}
                              >
                                {action.title}
                              </Typography>
                            </CardContent>
                          </Card>
                        </Tooltip>
                      </Grid>
                    ))}
                  </Grid>
                </Paper>
              </Slide>
            </Grid>

            {/* Pending Actions */}
            <Grid item xs={12} md={6}>
              <Slide in timeout={1200} direction="left">
                <Paper 
                  className="glass-card"
                  sx={{ 
                    p: 3, 
                    height: '100%',
                    background: 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: 3
                  }}
                >
                  <Box display="flex" alignItems="center" sx={{ mb: 3 }}>
                    <Avatar
                      sx={{
                        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                        mr: 2,
                        width: 40,
                        height: 40
                      }}
                    >
                      <Assignment />
                    </Avatar>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 600,
                        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                      }}
                    >
                      Pending Actions
                    </Typography>
                    <Box sx={{ ml: 'auto' }}>
                      <Button 
                        size="small" 
                        variant="outlined" 
                        color="secondary"
                        onClick={handleClearPending}
                        disabled={pendingActions.length === 0}
                        sx={{
                          borderColor: 'rgba(255,255,255,0.6)',
                          color: '#ffffff',
                          '&:hover': { borderColor: '#ffffff' }
                        }}
                      >
                        Clear
                      </Button>
                    </Box>
                  </Box>
                  <List sx={{ p: 0 }}>
                    {pendingActions.map((action, index) => (
                      <Fade in timeout={800 + index * 100} key={action.id}>
                        <ListItem 
                          sx={{ 
                            cursor: 'pointer',
                            borderRadius: 2,
                            mb: 1,
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.1)',
                              transform: 'translateX(4px)'
                            }
                          }} 
                          onClick={() => handlePendingClick(action.type)}
                        >
                          <ListItemIcon>
                            <Avatar
                              sx={{
                                width: 40,
                                height: 40,
                                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                                fontSize: '0.875rem',
                                fontWeight: 600
                              }}
                            >
                              {action.avatar}
                            </Avatar>
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                                {action.type}
                              </Typography>
                            }
                            secondary={
                              <Box>
                                <Typography variant="body2" sx={{ color: 'text.secondary', opacity: 0.95 }}>
                                  {action.employee}
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'text.secondary', opacity: 0.9 }}>
                                  {action.time}
                                </Typography>
                              </Box>
                            }
                          />
                          <Box display="flex" alignItems="center" gap={1}>
                            <Chip
                              icon={getPriorityIcon(action.priority)}
                              label={action.priority}
                              color={getPriorityColor(action.priority)}
                              size="small"
                              sx={{
                                fontWeight: 600,
                                textTransform: 'capitalize'
                              }}
                            />
                          </Box>
                        </ListItem>
                      </Fade>
                    ))}
                    {pendingActions.length === 0 && (
                      <Box sx={{ p: 2 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          No pending actions.
                        </Typography>
                      </Box>
                    )}
                  </List>
                </Paper>
              </Slide>
            </Grid>
          </Grid>
          <Paper
            sx={{
              p: 3,
              mt: 3,
              borderRadius: 3,
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          >
            <Box display="flex" alignItems="center" sx={{ mb: 2 }}>
              <Avatar
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  mr: 2,
                  width: 40,
                  height: 40,
                  color: '#fff'
                }}
              >
                <ReceiptLong />
              </Avatar>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: '#ffffff',
                  textShadow: '0 1px 3px rgba(0,0,0,0.4)'
                }}
              >
                Ledger Entries
              </Typography>
            </Box>
            {ledgers.length === 0 ? (
              <Box sx={{ p: 2 }}>
                <Typography variant="body2" sx={{ color: '#ffffff', opacity: 0.9 }}>No ledger entries yet</Typography>
              </Box>
            ) : (
              <List>
                {ledgers.map((l) => {
                  const chainLabel = getChainLabel(l.chain);
                  const txShort = l.txHash ? `${String(l.txHash).slice(0, 10)}…` : 'Pending';
                  const explorer = l.txHash ? `${getExplorerBase(l.chain)}${l.txHash}` : null;
                  return (
                    <ListItem
                      key={l._id}
                      sx={{
                        borderRadius: 2,
                        mb: 1,
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                      }}
                      secondaryAction={(
                        <Box display="flex" alignItems="center" gap={1}>
                          {l.onChain && <Chip label="on-chain" color="success" size="small" />}
                          {explorer && (
                            <Tooltip title="Open in Etherscan">
                              <Button size="small" component="a" href={explorer} target="_blank" rel="noopener noreferrer" startIcon={<Link fontSize="small" />}>Tx</Button>
                            </Tooltip>
                          )}
                        </Box>
                      )}
                    >
                      <ListItemIcon>
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                            color: '#fff',
                            fontSize: '0.9rem',
                            fontWeight: 700
                          }}
                        >
                          {String(l.transactionType || '').slice(0, 1).toUpperCase()}
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={`${(l.transactionType || '').toUpperCase()} • ${String(l.hashValue).slice(0, 12)}…`}
                        secondary={`${chainLabel} • ${getRelativeTime(l.timestamp)}`}
                        primaryTypographyProps={{ sx: { color: '#ffffff', fontWeight: 600 } }}
                        secondaryTypographyProps={{ sx: { color: '#e5e7eb' } }}
                      />
                    </ListItem>
                  );
                })}
              </List>
            )}
          </Paper>
        </Box>
      </Fade>
    </Container>
  );
};

export default AdminDashboard;
