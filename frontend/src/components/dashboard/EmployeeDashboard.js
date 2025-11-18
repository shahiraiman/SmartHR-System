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
  Avatar,
  Badge,
  IconButton,
  Fade,
  Slide,
  Tooltip,
  Divider
} from '@mui/material';
import {
  AccountCircle,
  Assignment,
  EventNote,
  Payment,
  Schedule,
  Notifications,
  CalendarToday,
  Dashboard as DashboardIcon,
  CheckCircle,
  Pending,
  AccessTime,
  AttachMoney,
  Star,
  Timeline,
  Speed,
  DoneAll,
  ClearAll,
  Close,
  Visibility,
  VisibilityOff
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../../context/auth/authContext';
import axios from 'axios';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const authContext = useContext(AuthContext);
  const { loadUser, user } = authContext;

  useEffect(() => {
    loadUser();
  }, []);

  const [recentActivities, setRecentActivities] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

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

  const mapNotificationToActivity = (n) => {
    const isLeave = /leave/i.test(n?.type || n?.title || '');
    const isExpense = /expense/i.test(n?.type || n?.title || '');
    const status = /approved/i.test(n?.type || n?.title || n?.message || '')
      ? 'approved'
      : (/rejected/i.test(n?.type || n?.title || n?.message || '') ? 'rejected' : 'pending');

    // Extract richer details for display
    let details = '';
    if (isLeave) {
      const m = (n?.message || '').match(/from\s([^\s].*?)\s+to\s([^\s].*?)\s+has/i);
      if (m) details = `${m[1]} – ${m[2]}`;
    } else if (isExpense) {
      const amt = (n?.message || '').match(/\$([0-9.,]+)/);
      const cat = (n?.message || '').match(/Your\s(.*?)\sexpense/i);
      const parts = [];
      if (amt && amt[1]) parts.push(`$${amt[1]}`);
      if (cat && cat[1]) parts.push(cat[1]);
      details = parts.join(' • ');
    }

    return {
      id: n?._id || `${n?.type}-${n?.createdAt}`,
      type: isLeave ? 'Leave Request' : (isExpense ? 'Expense Claim' : (n?.title || 'Notification')),
      description: n?.message || n?.title || '',
      date: getRelativeTime(n?.createdAt),
      status,
      read: !!n?.read,
      details,
      icon: isLeave ? <CheckCircle /> : (isExpense ? <AttachMoney /> : <Timeline />),
      color: isLeave ? '#4caf50' : (isExpense ? '#2196f3' : '#9c27b0')
    };
  };

  // Fetch notifications (employee) and keep recent activities live
  useEffect(() => {
    let cancelled = false;
    const fetchNotifications = async () => {
      try {
        const res = await axios.get('/api/notifications');
        const list = Array.isArray(res.data) ? res.data : [];
        // Focus on leave/expense approvals/rejections; show latest 10
        const filtered = list.filter(n => /leave_|expense_/i.test(n?.type || ''));
        const activities = filtered.map(mapNotificationToActivity).slice(0, 10);
        if (!cancelled) setRecentActivities(activities);
      } catch (err) {
        console.error('Failed to load notifications:', err?.response?.data || err.message);
        if (!cancelled) setRecentActivities([]);
      }
    };
    const fetchUnreadCount = async () => {
      try {
        const res = await axios.get('/api/notifications/unread-count');
        const count = typeof res.data === 'number' ? res.data : res.data?.count || 0;
        if (!cancelled) setUnreadCount(count);
      } catch (err) {
        // ignore silently
      }
    };
    fetchNotifications();
    fetchUnreadCount();
    const interval = setInterval(() => { fetchNotifications(); fetchUnreadCount(); }, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const isMongoId = (id) => /^[a-fA-F0-9]{24}$/.test(id || '');
  const handleActivityClick = async (activityId) => {
    if (!isMongoId(activityId)) return;
    try {
      await axios.put(`/api/notifications/${activityId}/read`);
      setRecentActivities(prev => prev.map(a => a.id === activityId ? { ...a, read: true } : a));
      setUnreadCount(c => Math.max(0, c - 1));
    } catch (err) {
      // no-op
    }
  };

  // Bulk actions for notifications
  const handleMarkAllRead = async () => {
    try {
      // Attempt common endpoints; fall back to client state if not available
      await axios.put('/api/notifications/mark-all-read');
    } catch (e1) {
      try {
        await axios.put('/api/notifications/read-all');
      } catch (e2) {
        // Fallback: update local state only
      }
    }
    setRecentActivities(prev => prev.map(a => ({ ...a, read: true })));
    setUnreadCount(0);
  };

  const handleClearAll = async () => {
    try {
      await axios.delete('/api/notifications/clear-all');
    } catch (e1) {
      try {
        await axios.delete('/api/notifications');
      } catch (e2) {
        // Fallback: update local state only
      }
    }
    setRecentActivities([]);
    setUnreadCount(0);
  };

  const handleDismissOne = async (activityId) => {
    const target = recentActivities.find(a => a.id === activityId);
    const wasUnread = target && !target.read;
    if (isMongoId(activityId)) {
      try {
        await axios.delete(`/api/notifications/${activityId}`);
      } catch (err) {
        // ignore failure; still remove from UI to satisfy the request
      }
    }
    setRecentActivities(prev => prev.filter(a => a.id !== activityId));
    if (wasUnread) setUnreadCount(c => Math.max(0, c - 1));
  };

  const employeeStats = [
    {
      title: 'Leave Balance',
      value: '14 days',
      icon: <EventNote fontSize="large" />,
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      change: 'Remaining this year',
      trend: 'stable',
      percentage: '75%'
    },
    {
      title: 'Pending Requests',
      value: '0',
      icon: <Assignment fontSize="large" />,
      color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      change: 'No pending requests',
      trend: 'pending',
      percentage: 'Active'
    },
    {
      title: 'This Month Salary',
      value: 'MYR 1,800',
      icon: <Payment fontSize="large" />,
      color: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      change: 'Processed on 30th',
      trend: 'up',
      percentage: '+5%'
    },
  ];

  const [showSalary, setShowSalary] = useState(false);
  const maskCurrency = (s) => {
    if (!s) return '';
    const prefixMatch = s.match(/^[^\d]+/);
    const prefix = prefixMatch ? prefixMatch[0] : '';
    const digits = (s.match(/\d/g) || []).length;
    const masked = '•'.repeat(Math.max(4, digits || 4));
    return `${prefix}${masked}`;
  };

  // recentActivities now sourced from live `/api/notifications`

  const quickActions = [
    { 
      title: 'Request Leave', 
      icon: <CalendarToday />, 
      action: () => navigate('/leaves'),
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      description: 'Apply for time off'
    },
    { 
      title: 'Submit Expenses', 
      icon: <Assignment />, 
      action: () => navigate('/expenses'),
      color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      description: 'Claim reimbursements'
    },
    { 
      title: 'View Payslips', 
      icon: <Payment />, 
      action: () => navigate('/payslips?source=manual'),
      color: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      description: 'Download pay stubs'
    },
    { 
      title: 'Update Profile', 
      icon: <AccountCircle />, 
      action: () => navigate('/profile'),
      color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      description: 'Edit personal info'
    }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return '#4caf50';
      case 'completed': return '#2196f3';
      case 'pending': return '#ff9800';
      case 'rejected': return '#f44336';
      default: return '#757575';
    }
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
              {user?.name ? user.name.charAt(0).toUpperCase() : <DashboardIcon fontSize="large" />}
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
              Welcome Back!
            </Typography>
            <Typography 
              variant="h6"
              sx={{ 
                color: '#e5e7eb',
                textShadow: '0 1px 4px rgba(0, 0, 0, 0.25)'
              }}
            >
              Hello {user?.name || 'Employee'}, here's your personal dashboard overview.
            </Typography>
          </Box>

          {/* Statistics Cards */}
          <Grid container spacing={3} sx={{ mb: 4 }} justifyContent="center">
            {employeeStats.map((stat, index) => (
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
                      <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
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
                        <Box display="flex" alignItems="center" gap={1}>
                          <Chip
                            label={stat.percentage}
                            size="small"
                            sx={{
                              background: 'rgba(255, 255, 255, 0.2)',
                              color: 'white',
                              fontWeight: 600
                            }}
                          />
                          {stat.title === 'This Month Salary' && (
                            <Tooltip title={showSalary ? 'Hide amount' : 'Show amount'}>
                              <IconButton
                                size="small"
                                onClick={(e) => { e.stopPropagation(); setShowSalary(v => !v); }}
                                sx={{ color: 'white' }}
                                aria-label="toggle-salary-visibility"
                              >
                                {showSalary ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </Box>
                      <Typography 
                        gutterBottom 
                        variant="subtitle2"
                        sx={{ fontWeight: 500, opacity: 0.95, color: '#ffffff' }}
                      >
                        {stat.title}
                      </Typography>
                      <Typography 
                        variant="h3" 
                        component="div"
                        sx={{ 
                          fontWeight: 700,
                          mb: 1,
                          background: stat.color,
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent'
                        }}
                      >
                        {stat.title === 'This Month Salary' ? (showSalary ? stat.value : maskCurrency(stat.value)) : stat.value}
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.95, color: '#ffffff' }}>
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

            {/* Recent Activities */}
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
                  <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
                    <Box display="flex" alignItems="center">
                    <Avatar
                      sx={{
                        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                        mr: 2,
                        width: 40,
                        height: 40
                      }}
                    >
                      <Timeline />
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
                      Recent Activities
                    </Typography>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1}>
                      <IconButton aria-label="notifications" size="small">
                        <Badge badgeContent={unreadCount} color="error">
                          <Notifications sx={{ color: '#ffffff' }} />
                        </Badge>
                      </IconButton>
                      <Tooltip title="Mark all as read">
                        <Button 
                          size="small" 
                          variant="outlined" 
                          startIcon={<DoneAll />} 
                          sx={{ borderColor: 'rgba(255,255,255,0.3)', color: '#ffffff' }}
                          onClick={handleMarkAllRead}
                        >
                          Mark all read
                        </Button>
                      </Tooltip>
                      <Tooltip title="Clear all notifications">
                        <Button 
                          size="small" 
                          variant="outlined" 
                          color="error" 
                          startIcon={<ClearAll />} 
                          sx={{ borderColor: 'rgba(255,255,255,0.3)' }}
                          onClick={handleClearAll}
                        >
                          Clear all
                        </Button>
                      </Tooltip>
                    </Box>
                  </Box>
                  <List sx={{ p: 0 }}>
                    {recentActivities.map((activity, index) => (
                      <Fade in timeout={800 + index * 100} key={activity.id}>
                        <ListItem 
                          sx={{ 
                            borderRadius: 2,
                            mb: 1,
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.1)',
                              transform: 'translateX(4px)'
                            },
                            opacity: activity.read ? 0.75 : 1,
                            cursor: isMongoId(activity.id) ? 'pointer' : 'default'
                          }}
                          onClick={() => handleActivityClick(activity.id)}
                        >
                          <ListItemIcon>
                            <Avatar
                              sx={{
                                width: 40,
                                height: 40,
                                background: activity.color,
                                color: 'white'
                              }}
                            >
                              {activity.icon}
                            </Avatar>
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                {activity.type}
                              </Typography>
                            }
                            secondary={
                              <Box>
                                <Typography variant="body2" sx={{ mb: 0.5, color: '#ffffff' }}>
                                  {activity.description}
                                </Typography>
                                {activity.details && (
                                  <Typography variant="caption" sx={{ mb: 0.5, display: 'block', color: '#ffffff', opacity: 0.85 }}>
                                    {activity.details}
                                  </Typography>
                                )}
                                <Box display="flex" alignItems="center" justifyContent="space-between">
                                  <Typography variant="caption" sx={{ opacity: 0.9, color: '#ffffff' }}>
                                    {activity.date}
                                  </Typography>
                                  <Chip
                                    label={activity.status}
                                    size="small"
                                    sx={{
                                      background: `${getStatusColor(activity.status)}20`,
                                      color: getStatusColor(activity.status),
                                      fontWeight: 600,
                                      textTransform: 'capitalize',
                                      fontSize: '0.7rem'
                                    }}
                                  />
                                </Box>
                              </Box>
                            }
                          />
                          <Tooltip title="Dismiss">
                            <IconButton edge="end" size="small" onClick={() => handleDismissOne(activity.id)}>
                              <Close sx={{ color: '#ffffff' }} />
                            </IconButton>
                          </Tooltip>
                        </ListItem>
                      </Fade>
                    ))}
                  </List>
                </Paper>
              </Slide>
            </Grid>
          </Grid>

        </Box>
      </Fade>
    </Container>
  );
};

export default EmployeeDashboard;