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
  InputAdornment,
  IconButton,
  Divider,
  Fade,
  Slide
} from '@mui/material';
import { 
  Email, 
  Lock, 
  Visibility, 
  VisibilityOff, 
  Google,
  Login as LoginIcon,
  Business
} from '@mui/icons-material';
import AuthContext from '../../context/auth/authContext';

// Backend API base for OAuth start
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const Login = () => {
  const navigate = useNavigate();
  const authContext = useContext(AuthContext);
  const { login, error, isAuthenticated, clearErrors, loadUser } = authContext;

  const [user, setUser] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);

  const { email, password } = user;

  useEffect(() => {
    // Handle server-side OAuth callback: /login?token=...
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (token) {
      localStorage.setItem('token', token);
      // Clean up querystring
      window.history.replaceState(null, '', window.location.pathname);
      // Load user and navigate
      loadUser?.();
      navigate('/dashboard');
    }
  }, [navigate, loadUser]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const onChange = e => setUser({ ...user, [e.target.name]: e.target.value });

  const onSubmit = e => {
    e.preventDefault();
    login({
      email,
      password
    });
  };

  const startGoogleOauth = () => {
    const front = window.location.origin;
    window.location.href = `${API_BASE_URL}/api/auth/google/start?front=${encodeURIComponent(front)}`;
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
      <Container maxWidth="sm">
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
                <Business sx={{ fontSize: 40, color: 'white' }} />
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
                Welcome Back
              </Typography>
              <Typography 
                variant="body1" 
                sx={{ 
                  color: '#6b7280',
                  fontSize: '1.1rem',
                  fontWeight: 500
                }}
              >
                Sign in to access your HR dashboard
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
                  <TextField
                    variant="outlined"
                    margin="normal"
                    required
                    fullWidth
                    id="email"
                    label="Email Address"
                    name="email"
                    autoComplete="email"
                    autoFocus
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
                      mb: 2,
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
                  <TextField
                    variant="outlined"
                    margin="normal"
                    required
                    fullWidth
                    name="password"
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    autoComplete="current-password"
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
                      mb: 3,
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
                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    startIcon={<LoginIcon />}
                    sx={{
                      mt: 2,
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
                    Sign In to Dashboard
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
                    or continue with
                  </Typography>
                </Box>

                <Button
                  variant="outlined"
                  fullWidth
                  onClick={startGoogleOauth}
                  startIcon={<Google />}
                  sx={{
                    py: 1.5,
                    borderRadius: 3,
                    borderColor: 'rgba(0,0,0,0.12)',
                    color: '#374151',
                    fontWeight: 600,
                    textTransform: 'none',
                    background: 'rgba(255, 255, 255, 0.8)',
                    '&:hover': {
                      background: 'rgba(255, 255, 255, 1)',
                      borderColor: '#667eea',
                      transform: 'translateY(-1px)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                    }
                  }}
                >
                  Continue with Google
                </Button>
              </Box>
            </Fade>
          </Paper>
        </Slide>
      </Container>
    </Box>
  );
};

export default Login;