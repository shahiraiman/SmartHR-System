import React, { useMemo, useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  TextField,
  IconButton,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemText,
  Avatar,
  Chip,
  Fade,
  Slide,
  InputAdornment,
  Card,
  CardContent,
  CircularProgress
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  Send as SendIcon,
  Search as SearchIcon,
  QuestionAnswer,
  SmartToy,
  Person,
  HelpOutline,
  Chat,
  AutoAwesome,
  Psychology
} from '@mui/icons-material';

const FAQ = () => {
  const faqs = useMemo(() => ([
    { 
      q: 'How do I reset my password?', 
      a: 'Go to Login, click "Forgot password" and follow the email instructions.',
      category: 'Account',
      icon: <Person />
    },
    { 
      q: 'How do I request leave?', 
      a: 'Navigate to Leaves, click "Request Leave", fill the form, and submit.',
      category: 'Leave',
      icon: <QuestionAnswer />
    },
    { 
      q: 'Where can I download my payslip?', 
      a: 'Open Payslips, select a month, then use the "Download" button.',
      category: 'Payroll',
      icon: <QuestionAnswer />
    },
    { 
      q: 'How do I submit an expense claim?', 
      a: 'Go to Expenses, click "New Claim", upload receipts, and submit for approval.',
      category: 'Expenses',
      icon: <QuestionAnswer />
    },
    { 
      q: 'Why can\'t I sign in with Google?', 
      a: 'Ensure Google client configuration includes your app origin. Try again after updating allowed origins.',
      category: 'Account',
      icon: <Person />
    },
    { 
      q: 'Who do I contact for HR support?', 
      a: 'Use the chatbox here, or contact HR via the Support page if available.',
      category: 'Support',
      icon: <HelpOutline />
    },
    // Extra guidance entries used for matching and suggestions
    { 
      q: 'Login issues or can\'t sign in',
      a: 'Check your email and password, or use Forgot password. If using Google, ensure the app origin is allowed in Google client settings.',
      category: 'Account',
      icon: <Person />
    },
    { 
      q: 'What roles can delete employees?',
      a: 'Admins can delete any employee. HR can delete non-admins. Managers and Employees cannot delete employees.',
      category: 'Employees',
      icon: <QuestionAnswer />
    },
  ]), []);

  const [filter, setFilter] = useState('');
  const filteredFaqs = useMemo(() =>
    faqs.filter(item => item.q.toLowerCase().includes(filter.toLowerCase())),
  [faqs, filter]);

  // Chatbox state
  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      text: 'Hi! I\'m your AI assistant. Ask me anything about the HR System or general questions. I\'m here to help! 🤖',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Lightweight keyword map and stopwords to improve local matching
  const keywordMap = useMemo(() => ({
    account: ['password', 'pass', 'reset', 'forgot', 'login', 'sign in', 'signin', 'credential', 'google'],
    leave: ['leave', 'vacation', 'holiday', 'time off', 'request'],
    payroll: ['payslip', 'salary', 'pay slip', 'download', 'payroll'],
    expenses: ['expense', 'claim', 'reimburse', 'receipt'],
    support: ['support', 'help', 'contact', 'assist'],
    employees: ['employee', 'delete employee', 'remove staff', 'role']
  }), []);

  const stopwords = useMemo(() => new Set([
    'the','a','an','is','are','of','for','to','in','on','with','and','or','about','this','that','my','me','i','do','can','how'
  ]), []);

  const tokenize = (text) => text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t && !stopwords.has(t));

  const scoreQuestion = (queryTokens, item) => {
    const questionTokens = tokenize(item.q);
    const overlap = queryTokens.filter(t => questionTokens.includes(t));
    return overlap.length;
  };

  const inferCategory = (text) => {
    const lower = text.toLowerCase();
    for (const [cat, kws] of Object.entries(keywordMap)) {
      if (kws.some(k => lower.includes(k))) return cat;
    }
    return null;
  };

  const findAnswerLocal = (text) => {
    // Try category inference first
    const cat = inferCategory(text);
    const queryTokens = tokenize(text);
    let candidates = faqs;
    if (cat) {
      candidates = faqs.filter(f => f.category.toLowerCase() === cat);
    }
    // Score by token overlap; pick the highest
    let best = null;
    let bestScore = 0;
    for (const item of candidates) {
      const s = scoreQuestion(queryTokens, item);
      if (s > bestScore) { bestScore = s; best = item; }
    }
    if (best && bestScore > 0) return best.a;
    // As a final attempt, do a simple includes match across all FAQs
    const lower = text.toLowerCase();
    const includesMatch = faqs.find(item => item.q.toLowerCase().includes(lower));
    if (includesMatch) return includesMatch.a;
    return null;
  };

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    const userMsg = { 
      role: 'user', 
      text: trimmed,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    // Prefer backend chat; fallback to local FAQ if backend fails
    setLoading(true);
    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed })
      });
      if (resp.ok) {
        const data = await resp.json();
        let textOut = (data && data.answer) ? String(data.answer) : '';
        const noAnswer = !textOut || /could not find an answer|no answer/i.test(textOut);
        if (noAnswer) {
          const local = findAnswerLocal(trimmed);
          textOut = local || 'I didn\'t find an exact match. Try these topics: Reset password, Request leave, Download payslip, Submit expense, Sign in with Google.';
        }
        setMessages(prev => [...prev, { role: 'assistant', text: textOut, timestamp: new Date() }]);
      } else {
        const local = findAnswerLocal(trimmed) || 'Sorry, I could not reach the chat service. Try keywords like password, leave, payslip, expenses, or Google sign-in.';
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          text: local,
          timestamp: new Date()
        }]);
      }
    } catch (e) {
      const local = findAnswerLocal(trimmed) || 'Network issue contacting chat service. Please try again later.';
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        text: local,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Account': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'Leave': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'Payroll': 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      'Expenses': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'Support': 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
    };
    return colors[category] || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 6 }}>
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
                fontSize: '2rem'
              }}
            >
              <HelpOutline fontSize="large" />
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
              Frequently Asked Questions
            </Typography>
            <Typography 
              variant="h6"
              sx={{ 
                color: '#e5e7eb',
                textShadow: '0 1px 4px rgba(0, 0, 0, 0.25)',
                maxWidth: 600,
                mx: 'auto'
              }}
            >
              Find quick answers to common questions or chat with our AI assistant for personalized help.
            </Typography>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' }, gap: 4 }}>
            {/* Left: FAQ list */}
            <Slide in timeout={600} direction="right">
              <Box>
                <Paper 
                  className="glass-card"
                  sx={{ 
                    p: 3, 
                    mb: 3,
                    background: 'rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: 3
                  }}
                >
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Search questions"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon sx={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        background: 'rgba(255, 255, 255, 0.05)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: 2,
                        '&:hover': {
                          background: 'rgba(255, 255, 255, 0.1)',
                        },
                        '&.Mui-focused': {
                          background: 'rgba(255, 255, 255, 0.1)',
                        }
                      }
                    }}
                  />
                </Paper>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {filteredFaqs.map((item, idx) => (
                    <Fade in timeout={400 + idx * 100} key={idx}>
                      <Card 
                        className="glass-card"
                        sx={{ 
                          background: 'rgba(255, 255, 255, 0.1)',
                          backdropFilter: 'blur(20px)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: 3,
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'translateY(-4px)',
                            boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                            background: 'rgba(255, 255, 255, 0.15)'
                          }
                        }}
                      >
                        <Accordion 
                          sx={{ 
                            background: 'transparent',
                            boxShadow: 'none',
                            '&:before': { display: 'none' }
                          }}
                        >
                          <AccordionSummary 
                            expandIcon={<ExpandMoreIcon sx={{ color: 'white' }} />}
                            sx={{ p: 2 }}
                          >
                            <Box display="flex" alignItems="center" sx={{ width: '100%' }}>
                              <Avatar
                                sx={{
                                  background: getCategoryColor(item.category),
                                  mr: 2,
                                  width: 40,
                                  height: 40
                                }}
                              >
                                {item.icon}
                              </Avatar>
                              <Box sx={{ flexGrow: 1 }}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'white' }}>
                                  {item.q}
                                </Typography>
                                <Chip
                                  label={item.category}
                                  size="small"
                                  sx={{
                                    background: getCategoryColor(item.category),
                                    color: 'white',
                                    fontWeight: 600,
                                    mt: 0.5
                                  }}
                                />
                              </Box>
                            </Box>
                          </AccordionSummary>
                          <AccordionDetails sx={{ p: 2, pt: 0 }}>
                            <Box sx={{ ml: 7 }}>
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  color: 'rgba(255, 255, 255, 0.8)',
                                  lineHeight: 1.6,
                                  background: 'rgba(255, 255, 255, 0.05)',
                                  p: 2,
                                  borderRadius: 2,
                                  border: '1px solid rgba(255, 255, 255, 0.1)'
                                }}
                              >
                                {item.a}
                              </Typography>
                            </Box>
                          </AccordionDetails>
                        </Accordion>
                      </Card>
                    </Fade>
                  ))}

                  {filteredFaqs.length === 0 && (
                    <Fade in timeout={600}>
                      <Paper 
                        className="glass-card"
                        sx={{ 
                          p: 4, 
                          textAlign: 'center',
                          background: 'rgba(255, 255, 255, 0.1)',
                          backdropFilter: 'blur(20px)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: 3
                        }}
                      >
                        <Avatar
                          sx={{
                            width: 60,
                            height: 60,
                            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                            mx: 'auto',
                            mb: 2
                          }}
                        >
                          <SearchIcon fontSize="large" />
                        </Avatar>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: 'white' }}>
                          No results found
                        </Typography>
                        <Typography color="textSecondary" sx={{ opacity: 0.7 }}>
                          Try different keywords or ask our AI assistant.
                        </Typography>
                      </Paper>
                    </Fade>
                  )}
                </Box>
              </Box>
            </Slide>

            {/* Right: Modern Chatbox */}
            <Slide in timeout={800} direction="left">
              <Paper 
                className="glass-card"
                sx={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  height: { lg: 700, xs: 500 },
                  background: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: 3,
                  overflow: 'hidden'
                }}
              >
                {/* Chat Header */}
                <Box 
                  sx={{ 
                    p: 3, 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                  }}
                >
                  <Box display="flex" alignItems="center">
                    <Avatar
                      sx={{
                        background: 'rgba(255, 255, 255, 0.2)',
                        mr: 2,
                        width: 48,
                        height: 48
                      }}
                    >
                      <SmartToy />
                    </Avatar>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        AI Assistant
                      </Typography>
                      <Box display="flex" alignItems="center">
                        <Box 
                          sx={{ 
                            width: 8, 
                            height: 8, 
                            borderRadius: '50%', 
                            background: '#4caf50',
                            mr: 1,
                            animation: 'pulse 2s infinite'
                          }} 
                        />
                        <Typography variant="caption" sx={{ opacity: 0.9 }}>
                          Online & Ready to Help
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </Box>

                {/* Messages Area */}
                <Box 
                  sx={{ 
                    flexGrow: 1, 
                    overflowY: 'auto', 
                    p: 2,
                    background: 'rgba(255, 255, 255, 0.02)'
                  }}
                >
                  {messages.map((m, i) => (
                    <Fade in timeout={300 + i * 100} key={i}>
                      <Box 
                        sx={{
                          display: 'flex',
                          justifyContent: m.role === 'assistant' ? 'flex-start' : 'flex-end',
                          mb: 2
                        }}
                      >
                        <Box 
                          sx={{
                            maxWidth: '85%',
                            display: 'flex',
                            alignItems: 'flex-start',
                            flexDirection: m.role === 'assistant' ? 'row' : 'row-reverse'
                          }}
                        >
                          <Avatar
                            sx={{
                              width: 32,
                              height: 32,
                              background: m.role === 'assistant' 
                                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                                : 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                              mx: 1,
                              fontSize: '0.8rem'
                            }}
                          >
                            {m.role === 'assistant' ? <AutoAwesome /> : <Person />}
                          </Avatar>
                          <Card
                            sx={{
                              background: m.role === 'assistant' 
                                ? 'rgba(0, 0, 0, 0.35)'
                                : 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                              backdropFilter: 'blur(10px)',
                              border: '1px solid rgba(255, 255, 255, 0.25)',
                              borderRadius: 3,
                              color: 'white'
                            }}
                          >
                            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  whiteSpace: 'pre-wrap',
                                  lineHeight: 1.6,
                                  color: '#f8fafc',
                                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.4)'
                                }}
                              >
                                {m.text}
                              </Typography
                              >
                              <Typography 
                                variant="caption" 
                                sx={{ 
                                  color: '#e5e7eb',
                                  opacity: 0.9,
                                  display: 'block',
                                  mt: 1,
                                  fontSize: '0.7rem'
                                }}
                              >
                                {m.timestamp?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </Typography>
                            </CardContent>
                          </Card>
                        </Box>
                      </Box>
                    </Fade>
                  ))}
                  
                  {loading && (
                    <Fade in>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Avatar
                          sx={{
                            width: 32,
                            height: 32,
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            mr: 1
                          }}
                        >
                          <Psychology />
                        </Avatar>
                        <Card
                          sx={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: 3
                          }}
                        >
                          <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center' }}>
                            <CircularProgress size={16} sx={{ mr: 1, color: 'white' }} />
                            <Typography variant="body2" sx={{ color: 'white' }}>
                              AI is thinking...
                            </Typography>
                          </CardContent>
                        </Card>
                      </Box>
                    </Fade>
                  )}
                </Box>

                {/* Input Area */}
                <Box 
                  sx={{ 
                    p: 2, 
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)'
                  }}
                >
                  {/* Quick reply suggestions */}
                  <Box sx={{ mb: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {['Reset password','Request leave','Download payslip','Submit expense','Sign in with Google'].map((label, idx) => (
                      <Chip 
                        key={idx}
                        label={label}
                        onClick={() => setInput(label)}
                        sx={{
                          background: 'rgba(255, 255, 255, 0.1)',
                          color: 'white',
                          border: '1px solid rgba(255,255,255,0.2)'
                        }}
                      />
                    ))}
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                    <TextField
                      fullWidth
                      multiline
                      maxRows={3}
                      placeholder="Ask me anything about HR or general questions..."
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      disabled={loading}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          background: 'rgba(255, 255, 255, 0.1)',
                          backdropFilter: 'blur(10px)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: 2,
                          color: 'white',
                          '&:hover': {
                            background: 'rgba(255, 255, 255, 0.15)',
                          },
                          '&.Mui-focused': {
                            background: 'rgba(255, 255, 255, 0.15)',
                          }
                        },
                        '& .MuiInputLabel-root': {
                          color: 'rgba(255, 255, 255, 0.7)'
                        },
                        '& .MuiOutlinedInput-input::placeholder': {
                          color: 'rgba(255, 255, 255, 0.5)'
                        }
                      }}
                    />
                    <IconButton 
                      onClick={sendMessage} 
                      disabled={!input.trim() || loading}
                      sx={{
                        background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                        color: 'white',
                        width: 48,
                        height: 48,
                        '&:hover': {
                          background: 'linear-gradient(135deg, #38f9d7 0%, #43e97b 100%)',
                          transform: 'scale(1.05)'
                        },
                        '&:disabled': {
                          background: 'rgba(255, 255, 255, 0.1)',
                          color: 'rgba(255, 255, 255, 0.3)'
                        },
                        transition: 'all 0.3s ease'
                      }}
                    >
                      <SendIcon />
                    </IconButton>
                  </Box>
                </Box>
              </Paper>
            </Slide>
          </Box>
        </Box>
      </Fade>
    </Container>
  );
};

export default FAQ;