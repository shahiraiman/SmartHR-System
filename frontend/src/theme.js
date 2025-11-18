import { createTheme } from '@mui/material/styles';

export const getTheme = (mode = 'light') => createTheme({
  palette: {
    mode,
    primary: { 
      main: '#667eea',
      light: '#818cf8',
      dark: '#4f46e5',
      contrastText: '#ffffff'
    },
    secondary: { 
      main: '#f093fb',
      light: '#fbbf24',
      dark: '#f59e0b',
      contrastText: '#ffffff'
    },
    success: { 
      main: '#10b981',
      light: '#34d399',
      dark: '#059669'
    },
    warning: { 
      main: '#f59e0b',
      light: '#fbbf24',
      dark: '#d97706'
    },
    error: { 
      main: '#ef4444',
      light: '#f87171',
      dark: '#dc2626'
    },
    info: {
      main: '#06b6d4',
      light: '#22d3ee',
      dark: '#0891b2'
    },
    background: { 
      default: mode === 'dark'
        ? 'linear-gradient(135deg, #111827 0%, #1f2937 100%)'
        : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      paper: mode === 'dark' ? '#1f2937' : '#ffffff'
    },
    text: {
      primary: mode === 'dark' ? '#f3f4f6' : '#1f2937',
      secondary: mode === 'dark' ? '#d1d5db' : '#6b7280'
    },
    grey: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827'
    }
  },
  shape: { borderRadius: 16 },
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 900,
      lg: 1200,
      xl: 1536,
    },
  },
  transitions: {
    duration: {
      shortest: 150,
      shorter: 200,
      short: 250,
      standard: 300,
      complex: 375,
      enteringScreen: 225,
      leavingScreen: 195,
    },
    easing: {
      easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
      easeOut: 'cubic-bezier(0.0, 0, 0.2, 1)',
      easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
      sharp: 'cubic-bezier(0.4, 0, 0.6, 1)',
    },
  },
  typography: {
    fontFamily: '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h1: { 
      fontWeight: 800, 
      fontSize: 'clamp(2.5rem, 5vw, 3.5rem)',
      color: '#ffffff',
      textShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
      lineHeight: 1.2
    },
    h2: { 
      fontWeight: 700, 
      fontSize: 'clamp(2rem, 4vw, 2.5rem)',
      color: '#1f2937',
      lineHeight: 1.3
    },
    h3: { 
      fontWeight: 700, 
      fontSize: 'clamp(1.75rem, 3.5vw, 2rem)',
      color: '#1f2937',
      lineHeight: 1.3
    },
    h4: { 
      fontWeight: 700, 
      fontSize: 'clamp(1.5rem, 3vw, 1.75rem)',
      color: '#1f2937',
      lineHeight: 1.4
    },
    h5: { 
      fontWeight: 600, 
      fontSize: 'clamp(1.25rem, 2.5vw, 1.5rem)',
      color: mode === 'dark' ? '#f3f4f6' : '#1f2937',
      lineHeight: 1.4
    },
    h6: { 
      fontWeight: 600, 
      fontSize: 'clamp(1.125rem, 2vw, 1.25rem)',
      color: '#1f2937',
      lineHeight: 1.4
    },
    subtitle1: {
      fontWeight: 500,
      fontSize: '1.1rem',
      color: '#4b5563'
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.6,
      color: '#374151'
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
      color: '#6b7280'
    },
    button: { 
      textTransform: 'none', 
      fontWeight: 600,
      fontSize: '0.95rem'
    },
  },
  shadows: [
    'none',
    '0px 2px 4px rgba(0, 0, 0, 0.05)',
    '0px 4px 8px rgba(0, 0, 0, 0.08)',
    '0px 8px 16px rgba(0, 0, 0, 0.1)',
    '0px 12px 24px rgba(0, 0, 0, 0.12)',
    '0px 16px 32px rgba(0, 0, 0, 0.15)',
    '0px 20px 40px rgba(0, 0, 0, 0.18)',
    '0px 24px 48px rgba(0, 0, 0, 0.2)',
    '0px 32px 64px rgba(0, 0, 0, 0.25)',
    '0px 40px 80px rgba(0, 0, 0, 0.3)',
    '0px 1px 3px rgba(0, 0, 0, 0.12), 0px 1px 2px rgba(0, 0, 0, 0.24)',
    '0px 3px 6px rgba(0, 0, 0, 0.16), 0px 3px 6px rgba(0, 0, 0, 0.23)',
    '0px 10px 20px rgba(0, 0, 0, 0.19), 0px 6px 6px rgba(0, 0, 0, 0.23)',
    '0px 14px 28px rgba(0, 0, 0, 0.25), 0px 10px 10px rgba(0, 0, 0, 0.22)',
    '0px 19px 38px rgba(0, 0, 0, 0.30), 0px 15px 12px rgba(0, 0, 0, 0.22)',
    '0px 24px 48px rgba(0, 0, 0, 0.35), 0px 19px 19px rgba(0, 0, 0, 0.22)',
    '0px 30px 60px rgba(0, 0, 0, 0.40), 0px 24px 24px rgba(0, 0, 0, 0.22)',
    '0px 36px 72px rgba(0, 0, 0, 0.45), 0px 30px 30px rgba(0, 0, 0, 0.22)',
    '0px 42px 84px rgba(0, 0, 0, 0.50), 0px 36px 36px rgba(0, 0, 0, 0.22)',
    '0px 48px 96px rgba(0, 0, 0, 0.55), 0px 42px 42px rgba(0, 0, 0, 0.22)',
    '0px 54px 108px rgba(0, 0, 0, 0.60), 0px 48px 48px rgba(0, 0, 0, 0.22)',
    '0px 60px 120px rgba(0, 0, 0, 0.65), 0px 54px 54px rgba(0, 0, 0, 0.22)',
    '0px 66px 132px rgba(0, 0, 0, 0.70), 0px 60px 60px rgba(0, 0, 0, 0.22)',
    '0px 72px 144px rgba(0, 0, 0, 0.75), 0px 66px 66px rgba(0, 0, 0, 0.22)',
    '0px 78px 156px rgba(0, 0, 0, 0.80), 0px 72px 72px rgba(0, 0, 0, 0.22)'
  ],
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          backgroundAttachment: 'fixed',
          minHeight: '100vh',
          color: '#e5e7eb',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          textRendering: 'optimizeLegibility'
        },
        '*': { 
          boxSizing: 'border-box',
          scrollbarWidth: 'thin',
          scrollbarColor: '#cbd5e1 #f1f5f9'
        },
        '*::-webkit-scrollbar': {
          width: '8px',
          height: '8px'
        },
        '*::-webkit-scrollbar-track': {
          background: '#f1f5f9',
          borderRadius: '4px'
        },
        '*::-webkit-scrollbar-thumb': {
          background: '#cbd5e1',
          borderRadius: '4px',
          '&:hover': {
            background: '#94a3b8'
          }
        }
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          color: '#1f2937'
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 24,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative',
          overflow: 'hidden',
          cursor: 'pointer',
          color: '#1f2937',
          [theme.breakpoints.down('md')]: {
            borderRadius: 20,
            boxShadow: '0 12px 24px rgba(0, 0, 0, 0.08)'
          },
          [theme.breakpoints.down('sm')]: {
            borderRadius: 16,
            margin: '0.5rem 0',
            boxShadow: '0 8px 16px rgba(0, 0, 0, 0.06)'
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: 'linear-gradient(90deg, #667eea, #764ba2, #f093fb)',
            transform: 'translateX(-100%)',
            transition: 'transform 0.3s ease',
            zIndex: 1
          },
          '&:hover': {
            transform: 'translateY(-8px) scale(1.02)',
            boxShadow: '0 32px 64px rgba(0, 0, 0, 0.15)',
            border: '1px solid rgba(102, 126, 234, 0.3)',
            '&::before': {
              transform: 'translateX(0)'
            }
          },
          '&:active': {
            transform: 'translateY(-4px) scale(1.01)',
            transition: 'all 0.1s cubic-bezier(0.4, 0, 0.2, 1)'
          },
          '&.stagger-1': {
            animationDelay: '0.1s'
          },
          '&.stagger-2': {
            animationDelay: '0.2s'
          },
          '&.stagger-3': {
            animationDelay: '0.3s'
          },
          '&.stagger-4': {
            animationDelay: '0.4s'
          }
        }),
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 20,
          background: theme.palette.background.paper,
          backdropFilter: 'blur(20px)',
          border: '1px solid ' + (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'),
          boxShadow: theme.palette.mode === 'dark' ? '0 16px 32px rgba(0, 0, 0, 0.35)' : '0 16px 32px rgba(0, 0, 0, 0.1)',
          color: theme.palette.text.primary
        }),
        elevation1: ({ theme }) => ({
          boxShadow: theme.palette.mode === 'dark' ? '0 4px 8px rgba(0, 0, 0, 0.3)' : '0 4px 8px rgba(0, 0, 0, 0.08)'
        }),
        elevation2: ({ theme }) => ({
          boxShadow: theme.palette.mode === 'dark' ? '0 8px 16px rgba(0, 0, 0, 0.35)' : '0 8px 16px rgba(0, 0, 0, 0.1)'
        }),
        elevation3: ({ theme }) => ({
          boxShadow: theme.palette.mode === 'dark' ? '0 12px 24px rgba(0, 0, 0, 0.4)' : '0 12px 24px rgba(0, 0, 0, 0.12)'
        })
      },
    },
    MuiContainer: {
      styleOverrides: {
        root: ({ theme }) => ({
          paddingTop: '2rem',
          paddingBottom: '2rem',
          [theme.breakpoints.down('md')]: {
            paddingTop: '1rem',
            paddingBottom: '1rem',
            paddingLeft: '1rem',
            paddingRight: '1rem'
          },
          [theme.breakpoints.down('sm')]: {
            paddingTop: '0.5rem',
            paddingBottom: '0.5rem',
            paddingLeft: '0.75rem',
            paddingRight: '0.75rem'
          }
        })
      }
    },
    MuiTableHead: {
      styleOverrides: {
        root: ({ theme }) => ({
          background: theme.palette.mode === 'dark' 
            ? 'rgba(255, 255, 255, 0.06)'
            : 'rgba(0, 0, 0, 0.02)',
          '& .MuiTableCell-head': {
            fontWeight: 700,
            fontSize: '0.875rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: theme.palette.text.secondary
          }
        }),
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': {
            backgroundColor: 'rgba(102, 126, 234, 0.04)',
            transform: 'scale(1.01)',
            transition: 'all 0.2s ease'
          }
        }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          fontWeight: 600,
          fontSize: '0.8rem',
          height: '28px',
          '&.MuiChip-colorPrimary': {
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white'
          },
          '&.MuiChip-colorSecondary': {
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            color: 'white'
          },
          '&.MuiChip-colorSuccess': {
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: 'white'
          },
          '&.MuiChip-colorWarning': {
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: 'white'
          },
          '&.MuiChip-colorError': {
            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
            color: 'white'
          }
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 14,
          paddingInline: 24,
          paddingBlock: 12,
          fontSize: '0.95rem',
          fontWeight: 600,
          textTransform: 'none',
          position: 'relative',
          overflow: 'hidden',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          minHeight: '44px', // Touch-friendly minimum height
          [theme.breakpoints.down('md')]: {
            paddingInline: 20,
            paddingBlock: 14,
            fontSize: '0.9rem',
            minHeight: '48px'
          },
          [theme.breakpoints.down('sm')]: {
            paddingInline: 16,
            paddingBlock: 16,
            fontSize: '0.875rem',
            minHeight: '52px',
            width: '100%' // Full width on mobile for easier tapping
          },
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 12px 24px rgba(0, 0, 0, 0.15)'
          },
          '&:active': {
            transform: 'translateY(0)',
            transition: 'all 0.1s cubic-bezier(0.4, 0, 0.2, 1)'
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 0,
            height: 0,
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.3)',
            transform: 'translate(-50%, -50%)',
            transition: 'width 0.6s, height 0.6s',
            zIndex: 0
          },
          '&:active::before': {
            width: '300px',
            height: '300px'
          },
          '& > *': {
            position: 'relative',
            zIndex: 1
          }
        }),
        contained: {
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          boxShadow: '0 8px 16px rgba(102, 126, 234, 0.3)',
          '&:hover': {
            background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
            boxShadow: '0 16px 32px rgba(102, 126, 234, 0.4)'
          },
          '&:active': {
            background: 'linear-gradient(135deg, #4c51bf 0%, #553c9a 100%)'
          }
        },
        outlined: {
          borderColor: '#667eea',
          color: '#667eea',
          borderWidth: '2px',
          '&:hover': {
            borderColor: '#5a67d8',
            backgroundColor: 'rgba(102, 126, 234, 0.04)',
            borderWidth: '2px'
          }
        },
        text: {
          color: '#667eea',
          '&:hover': {
            backgroundColor: 'rgba(102, 126, 234, 0.04)'
          }
        }
      },
      defaultProps: { disableElevation: false },
    },
    MuiTextField: { 
      styleOverrides: {
        root: ({ theme }) => ({
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.02)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: '-100%',
              width: '100%',
              height: '100%',
              background: 'linear-gradient(90deg, transparent, rgba(102, 126, 234, 0.1), transparent)',
              transition: 'left 0.5s ease',
              zIndex: 1
            },
            '&:hover': {
              backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
              transform: 'translateY(-1px)',
              boxShadow: theme.palette.mode === 'dark' ? '0 4px 8px rgba(0, 0, 0, 0.35)' : '0 4px 8px rgba(0, 0, 0, 0.08)',
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: theme.palette.primary.main,
                borderWidth: '2px'
              },
              '&::before': {
                left: '100%'
              }
            },
            '&.Mui-focused': {
              backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 0, 0, 0.06)',
              transform: 'translateY(-2px)',
              boxShadow: theme.palette.mode === 'dark' ? '0 8px 16px rgba(102, 126, 234, 0.25)' : '0 8px 16px rgba(102, 126, 234, 0.15)',
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: theme.palette.primary.main,
                borderWidth: '2px',
                boxShadow: '0 0 0 3px rgba(102, 126, 234, 0.1)'
              }
            },
            '&.Mui-error': {
              '&:hover, &.Mui-focused': {
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: theme.palette.error.main,
                  boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.1)'
                }
              }
            }
          },
          '& .MuiInputLabel-root': {
            color: theme.palette.text.secondary,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            '&.Mui-focused': {
              color: theme.palette.primary.main,
              transform: 'translate(14px, -9px) scale(0.75)'
            },
            '&.Mui-error': {
              '&.Mui-focused': {
                color: theme.palette.error.main
              }
            }
          },
          '& .MuiFormHelperText-root': {
            marginLeft: 4,
            fontSize: '0.75rem',
            '&.Mui-error': {
              color: theme.palette.error.main
            }
          },
          [theme.breakpoints.down('sm')]: {
            '& .MuiOutlinedInput-root': {
              fontSize: '16px', // Prevents zoom on iOS
              minHeight: '48px'
            },
            '& .MuiInputLabel-root': {
              fontSize: '16px'
            }
          }
        }),
      },
      defaultProps: { size: 'medium' }
    },
    MuiSelect: { 
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 12,
          backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.02)'
        })
      },
      defaultProps: { size: 'medium' }
    },
    MuiFormControl: { defaultProps: { size: 'medium' } },
    MuiFormControlLabel: {
      styleOverrides: {
        label: ({ theme }) => ({
          color: theme.palette.text.primary,
          opacity: 0.9
        }),
        root: ({ theme }) => ({
          '&.Mui-disabled .MuiFormControlLabel-label': {
            color: theme.palette.text.secondary,
            opacity: 0.75
          }
        })
      }
    },
    MuiAccordion: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: '16px !important',
          marginBottom: '12px',
          background: theme.palette.background.paper,
          backdropFilter: 'blur(10px)',
          border: '1px solid ' + (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'),
          boxShadow: theme.palette.mode === 'dark' ? '0 8px 16px rgba(0, 0, 0, 0.35)' : '0 8px 16px rgba(0, 0, 0, 0.08)',
          '&:before': {
            display: 'none'
          },
          '&.Mui-expanded': {
            margin: '0 0 12px 0',
            boxShadow: theme.palette.mode === 'dark' ? '0 12px 24px rgba(0, 0, 0, 0.4)' : '0 12px 24px rgba(0, 0, 0, 0.12)'
          }
        })
      }
    },
    MuiAccordionSummary: {
      styleOverrides: {
        root: {
          borderRadius: '16px',
          '&.Mui-expanded': {
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0
          }
        }
      }
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          height: 8,
          backgroundColor: 'rgba(102, 126, 234, 0.1)'
        },
        bar: {
          borderRadius: 8,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        }
      }
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }
      }
    }
  },
});

const theme = getTheme('light');
export default theme;