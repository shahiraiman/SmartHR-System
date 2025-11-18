import React, { useContext, useEffect, useMemo, useState } from 'react';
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
  MenuItem
} from '@mui/material';
import AuthContext from '../../context/auth/authContext';
import axios from 'axios';
import setAuthToken from '../../utils/setAuthToken';
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const ProfileSettings = () => {
  const authContext = useContext(AuthContext);
  const { user, loadUser } = authContext;

  const [profile, setProfile] = useState({ name: '', email: '', department: '', position: '' });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveErr, setSaveErr] = useState('');

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  useEffect(() => {
    // ensure user is loaded
    if (!user) {
      loadUser();
    }
  }, []);

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        email: user.email || '',
        department: user.department || '',
        position: user.position || ''
      });
    }
  }, [user]);

  const onProfileChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async () => {
    if (!user?._id) return;
    setSaving(true);
    setSaveMsg('');
    setSaveErr('');
    try {
      // Ensure auth header is set for protected route
      if (localStorage.token) {
        setAuthToken(localStorage.token);
      }
      const res = await axios.put(`${API_BASE}/api/employees/${user._id}`, profile);
      setSaveMsg('Profile updated successfully');
      await loadUser();
    } catch (err) {
      setSaveErr(err?.response?.data?.msg || err?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPwdSaving(true);
    setPwdMsg('');
    setPwdErr('');
    try {
      // Ensure auth header is set for protected route
      if (localStorage.token) {
        setAuthToken(localStorage.token);
      }
      await axios.put(`${API_BASE}/api/auth/password`, { oldPassword, newPassword });
      setPwdMsg('Password updated successfully');
      setOldPassword('');
      setNewPassword('');
    } catch (err) {
      setPwdErr(err?.response?.data?.msg || err?.message || 'Failed to change password');
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>Profile Settings</Typography>

        <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Profile Information</Typography>
        {saveMsg && <Alert severity="success" sx={{ mb: 2 }}>{saveMsg}</Alert>}
        {saveErr && <Alert severity="error" sx={{ mb: 2 }}>{saveErr}</Alert>}
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField label="Name" name="name" value={profile.name} onChange={onProfileChange} fullWidth />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField label="Email" name="email" value={profile.email} onChange={onProfileChange} fullWidth />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Department"
              name="department"
              value={profile.department}
              onChange={onProfileChange}
              fullWidth
            >
              {['Engineer', 'Marketing', 'IT'].map((opt) => (
                <MenuItem key={opt} value={opt}>{opt}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              label="Position"
              name="position"
              value={profile.position}
              onChange={onProfileChange}
              fullWidth
            >
              {['Project Engineer', 'Managing Director', 'Designer', 'Administrator'].map((opt) => (
                <MenuItem key={opt} value={opt}>{opt}</MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
        <Box sx={{ mt: 2 }}>
          <Button variant="contained" onClick={handleSaveProfile} disabled={saving}>Save Profile</Button>
        </Box>

        <Divider sx={{ my: 3 }} />

        <Typography variant="h6" sx={{ mb: 1 }}>Change Password</Typography>
        {pwdMsg && <Alert severity="success" sx={{ mb: 2 }}>{pwdMsg}</Alert>}
        {pwdErr && <Alert severity="error" sx={{ mb: 2 }}>{pwdErr}</Alert>}
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField type="password" label="Old Password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} fullWidth />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField type="password" label="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} fullWidth />
          </Grid>
        </Grid>
        <Box sx={{ mt: 2 }}>
          <Button variant="outlined" onClick={handleChangePassword} disabled={pwdSaving || !oldPassword || !newPassword}>Update Password</Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default ProfileSettings;