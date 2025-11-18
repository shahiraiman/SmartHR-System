import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Container, 
  Paper, 
  TextField, 
  Button, 
  Typography, 
  Box, 
  Alert,
  MenuItem,
  InputAdornment,
  IconButton,
  Divider,
  Fade,
  Slide,
  Grid
} from '@mui/material';
import { 
  Person, 
  Email, 
  Lock, 
  Visibility, 
  VisibilityOff, 
  Google,
  PersonAdd,
  Business,
  Work,
  Badge
} from '@mui/icons-material';
import AuthContext from '../../context/auth/authContext';
import { GoogleLogin } from '@react-oauth/google';

// Add guard for invalid/missing Google Client ID
const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
const hasValidGoogleClientId = Boolean(
  GOOGLE_CLIENT_ID &&
  GOOGLE_CLIENT_ID.includes('.apps.googleusercontent.com') &&
  !GOOGLE_CLIENT_ID.startsWith('YOUR_GOOGLE_CLIENT_ID')
);

const Register = () => {
  const authContext = useContext(AuthContext);
  const { register, googleLogin, error, clearErrors, isAuthenticated } = authContext;
  const navigate = useNavigate();

  const ROLE_OPTIONS = [
    { value: 'employee', label: 'Employee' },
    { value: 'admin', label: 'Admin' }
  ];

  const DEPARTMENT_OPTIONS = ['Engineer', 'Marketing', 'IT'];
  const POSITION_OPTIONS = ['Project Engineer', 'Managing Director', 'Designer', 'Administrator'];

  const [user, setUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    department: '',
    position: ''
  });
  const [showPassword, setShowPassword] = useState(false);

  const { name, email, password, role, department, position } = user;

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }

    if (error) {
      console.error('Registration error:', error);
    }
  }, [error, isAuthenticated, navigate]);

  const onChange = e => setUser({ ...user, [e.target.name]: e.target.value });

  const onSubmit = e => {
    e.preventDefault();
    if (name === '' || email === '' || password === '') {
      console.error('Please fill in all fields');
    } else {
      register({
        name,
        email,
        password,
        role,
        department,
        position
      });
    }
  };

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <Box 
      sx={{ 
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        p: 2
      }}
    >
      <Container maxWidth="md">
        <Slide direction="up" in={true} mountOnEnter unmountOnExit timeout={800}>
          <Paper 
            elevation={0}
            className="glass-effect"
            sx={{ 
              p: { xs: 3, sm: 5 },
              borderRadius: 4,
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 25px 50px rgba(0, 0, 0, 0.15)'
            }}
          >
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Box 
                sx={{ 
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  mb: 3,
                  boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)'
                }}
              >
                <PersonAdd sx={{ fontSize: 40, color: 'white' }} />
              </Box>
              <Typography 
                variant="h3" 
                className="gradient-text"
                sx={{ 
                  fontWeight: 800,
                  mb: 1,
                  fontSize: { xs: '2rem', sm: '2.5rem' }
                }}
              >
                Join Our Team
              </Typography>
              <Typography 
                variant="body1" 
                sx={{ 
                  color: '#6b7280',
                  fontSize: '1.1rem',
                  fontWeight: 500
                }}
              >
                Create your HR system account
              </Typography>
            </Box>
            
            <Fade in={true} timeout={1000}>
              <Box>
                {error && (
                  <Alert 
                    severity="error" 
                    sx={{ 
                      mb: 3,
                      borderRadius: 2,
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.2)'
                    }}
                  >
                    {error}
                  </Alert>
                )}
                
                <form onSubmit={onSubmit}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        variant="outlined"
                        required
                        fullWidth
                        id="name"
                        label="Full Name"
                        name="name"
                        autoComplete="name"
                        autoFocus
                        value={name}
                        onChange={onChange}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Person sx={{ color: '#667eea' }} />
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 3,
                            background: 'rgba(255, 255, 255, 0.8)',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.9)'
                            },
                            '&.Mui-focused': {
                              background: 'rgba(255, 255, 255, 1)'
                            }
                          }
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        variant="outlined"
                        required
                        fullWidth
                        id="email"
                        label="Email Address"
                        name="email"
                        autoComplete="email"
                        value={email}
                        onChange={onChange}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Email sx={{ color: '#667eea' }} />
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 3,
                            background: 'rgba(255, 255, 255, 0.8)',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.9)'
                            },
                            '&.Mui-focused': {
                              background: 'rgba(255, 255, 255, 1)'
                            }
                          }
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        variant="outlined"
                        required
                        fullWidth
                        name="password"
                        label="Password"
                        type={showPassword ? 'text' : 'password'}
                        id="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={onChange}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Lock sx={{ color: '#667eea' }} />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                aria-label="toggle password visibility"
                                onClick={handleTogglePasswordVisibility}
                                edge="end"
                                sx={{ color: '#667eea' }}
                              >
                                {showPassword ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 3,
                            background: 'rgba(255, 255, 255, 0.8)',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.9)'
                            },
                            '&.Mui-focused': {
                              background: 'rgba(255, 255, 255, 1)'
                            }
                          }
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        variant="outlined"
                        required
                        fullWidth
                        select
                        name="role"
                        label="Role"
                        value={role}
                        onChange={onChange}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Badge sx={{ color: '#667eea' }} />
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 3,
                            background: 'rgba(255, 255, 255, 0.8)',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.9)'
                            },
                            '&.Mui-focused': {
                              background: 'rgba(255, 255, 255, 1)'
                            }
                          }
                        }}
                      >
                        {ROLE_OPTIONS.map(opt => (
                          <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        variant="outlined"
                        required
                        fullWidth
                        select
                        name="department"
                        label="Department"
                        value={department}
                        onChange={onChange}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Business sx={{ color: '#667eea' }} />
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 3,
                            background: 'rgba(255, 255, 255, 0.8)',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.9)'
                            },
                            '&.Mui-focused': {
                              background: 'rgba(255, 255, 255, 1)'
                            }
                          }
                        }}
                      >
                        {DEPARTMENT_OPTIONS.map(opt => (
                          <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        variant="outlined"
                        required
                        fullWidth
                        select
                        name="position"
                        label="Position"
                        value={position}
                        onChange={onChange}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Work sx={{ color: '#667eea' }} />
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 3,
                            background: 'rgba(255, 255, 255, 0.8)',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.9)'
                            },
                            '&.Mui-focused': {
                              background: 'rgba(255, 255, 255, 1)'
                            }
                          }
                        }}
                      >
                        {POSITION_OPTIONS.map(opt => (
                          <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                  
                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    startIcon={<PersonAdd />}
                    sx={{
                      mt: 4,
                      mb: 3,
                      py: 1.8,
                      borderRadius: 3,
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 12px 35px rgba(102, 126, 234, 0.4)'
                      }
                    }}
                  >
                    Create Account
                  </Button>
                </form>

                <Box sx={{ position: 'relative', my: 3 }}>
                  <Divider sx={{ borderColor: 'rgba(0,0,0,0.1)' }} />
                  <Typography
                    variant="body2"
                    sx={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      background: 'rgba(255, 255, 255, 0.95)',
                      px: 2,
                      color: '#6b7280',
                      fontWeight: 500
                    }}
                  >
                    or register with
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                  {hasValidGoogleClientId ? (
                    <GoogleLogin
                      onSuccess={(credentialResponse) => {
                        const credential = credentialResponse?.credential;
                        if (credential) {
                          googleLogin(credential);
                        }
                      }}
                      onError={() => {
                        clearErrors();
                      }}
                    />
                  ) : (
                    <Alert 
                      severity="warning" 
                      sx={{ 
                        borderRadius: 2,
                        background: 'rgba(245, 158, 11, 0.1)',
                        border: '1px solid rgba(245, 158, 11, 0.2)'
                      }}
                    >
                      Google Sign-In is unavailable. Configure a valid Client ID.
                    </Alert>
                  )}
                </Box>
              </Box>
            </Fade>
          </Paper>
        </Slide>
      </Container>
    </Box>
  );
};

export default Register;