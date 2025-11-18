import React, { useEffect, useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  Alert,
  Divider,
  Switch,
  FormControlLabel,
  MenuItem
} from '@mui/material';
import AdminLayout from '../layout/AdminLayout';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const defaultSettings = {
  companyName: '',
  timezone: 'UTC',
  theme: 'light',
  payrollPeriod: 'monthly',
  autoPayrollSync: true
};

const SystemSettings = () => {
  const [settings, setSettings] = useState(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    try {
      const cached = localStorage.getItem('systemSettings');
      if (cached) {
        setSettings({ ...defaultSettings, ...JSON.parse(cached) });
      }
    } catch (_) {}
  }, []);

  const handleChange = (field) => (event) => {
    const value =
      event.target?.type === 'checkbox'
        ? event.target.checked
        : event.target?.value ?? event;
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const saveSettings = async () => {
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      localStorage.setItem('systemSettings', JSON.stringify(settings));
      // Broadcast to app so ThemeProvider updates immediately
      try {
        window.dispatchEvent(new CustomEvent('settings:updated', { detail: settings }));
      } catch (_) {}
      try {
        await axios.post(`${API_BASE}/api/admin/settings`, settings, {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (err) {
        // backend optional
      }
      setMessage({ type: 'success', text: 'Settings saved successfully.' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="System Settings">
      <Container maxWidth="md">
        <Paper elevation={6} sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
            General
          </Typography>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Company Name"
                value={settings.companyName}
                onChange={handleChange('companyName')}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Timezone"
                value={settings.timezone}
                onChange={handleChange('timezone')}
              >
                {['UTC', 'America/New_York', 'Europe/London', 'Asia/Singapore'].map((tz) => (
                  <MenuItem key={tz} value={tz}>{tz}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
            Appearance
          </Typography>
          <FormControlLabel
            control={<Switch checked={settings.theme === 'dark'} onChange={(e) => {
              const nextTheme = e.target.checked ? 'dark' : 'light';
              setSettings((prev) => ({ ...prev, theme: nextTheme }));
              try {
                window.dispatchEvent(new CustomEvent('settings:updated', { detail: { ...settings, theme: nextTheme } }));
              } catch (_) {}
            }} />}
            label="Use dark theme"
          />

          <Divider sx={{ my: 2 }} />

          <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
            Payroll
          </Typography>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Default Pay Period"
                value={settings.payrollPeriod}
                onChange={handleChange('payrollPeriod')}
              >
                {['monthly', 'biweekly', 'weekly'].map((p) => (
                  <MenuItem key={p} value={p}>{p}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.autoPayrollSync}
                    onChange={handleChange('autoPayrollSync')}
                  />
                }
                label="Auto-sync payroll when empty"
              />
            </Grid>
          </Grid>

          {message.text && (
            <Alert severity={message.type} sx={{ mb: 2 }}>
              {message.text}
            </Alert>
          )}

          <Box display="flex" justifyContent="flex-end" mt={2}>
            <Button variant="contained" onClick={saveSettings} disabled={saving}>
              {saving ? 'Saving…' : 'Save Settings'}
            </Button>
          </Box>
        </Paper>
      </Container>
    </AdminLayout>
  );
};

export default SystemSettings;