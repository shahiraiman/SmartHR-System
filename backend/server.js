const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const path = require('path');
let MongoMemoryServer;
try {
  ({ MongoMemoryServer } = require('mongodb-memory-server'));
} catch (e) {
  MongoMemoryServer = null;
}

// Load environment variables
dotenv.config();

// Import routes
// Ensure schemas are extended with blockchain fields before routes
require('./models/bootstrapBlockchain');
const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employees');
const payslipRoutes = require('./routes/payslips');
const payrollRoutes = require('./routes/payroll');
const leaveRoutes = require('./routes/leaves');
const expenseRoutes = require('./routes/expenses');
const notificationRoutes = require('./routes/notifications');
const ledgerRoutes = require('./routes/ledger');

// Initialize Express app
const app = express();

// Middleware
app.use(cors());
// Increase body size limits to support file attachments (base64) and larger payloads
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/payslips', payslipRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', require('./routes/chat'));
app.use('/api/ledger', ledgerRoutes);

// Temporary safeguard: ensure password change route is available even if router mounting fails
const auth = require('./middleware/auth');
const User = require('./models/User');
app.put('/api/auth/password', auth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ msg: 'oldPassword and newPassword are required' });
    }

    const user = await User.findById(req.user.id);
    if (!user || !user.password) {
      return res.status(400).json({ msg: 'Password change not available for this account' });
    }

    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Old password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    console.log('Password updated via server safeguard route for user', req.user.id);
    return res.json({ msg: 'Password updated successfully' });
  } catch (err) {
    console.error('Password update error:', err.message);
    res.status(500).send('Server error');
  }
});

let memServer;
const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/hrsystem';
  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected');
    await initializeModels();
    await seedAdmin();
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    if (!memServer && MongoMemoryServer) {
      try {
        memServer = await MongoMemoryServer.create({
          instance: {
            dbName: 'hrsystem',
            dbPath: path.join(__dirname, '.mongodb')
          }
        });
        const memUri = memServer.getUri('hrsystem');
        await mongoose.connect(memUri);
        console.log('MongoDB in-memory started');
        await initializeModels();
        await seedAdmin();
        return;
      } catch (memErr) {
        console.error('Failed to start in-memory MongoDB:', memErr.message);
      }
    }
    setTimeout(connectDB, 5000);
  }
};
connectDB();

// Create HTTP server and Socket.IO instance
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token || '';
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'hrsystemsecret');
    socket.user = decoded.user;
    // Join per-user room
    socket.join(`user:${decoded.user.id}`);
    // Admin/HR/Manager room for broad updates
    if (['hr', 'admin', 'manager'].includes(decoded.user.role)) {
      socket.join('admins');
    }
    // Optional: acknowledge
    socket.emit('connected', { ok: true });
  } catch (err) {
    // If auth fails, disconnect
    socket.emit('error', { message: 'Invalid token' });
    socket.disconnect(true);
  }
});

// Make io available to routes
app.set('io', io);

app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = states[mongoose.connection.readyState] || 'unknown';
  res.json({ db: state, uptime: process.uptime(), inMemory: !!memServer });
});

let modelStatus = {};
const initializeModels = async () => {
  const User = require('./models/User');
  const Employee = require('./models/Employee');
  const Leave = require('./models/Leave');
  const Expense = require('./models/Expense');
  const Payslip = require('./models/Payslip');
  const Notification = require('./models/Notification');
  const Timesheet = require('./models/Timesheet');
  const Ledger = require('./models/Ledger');
  const Policy = require('./models/Policy');
  await Promise.all([
    User.init(),
    Employee.init(),
    Leave.init(),
    Expense.init(),
    Payslip.init(),
    Notification.init(),
    Timesheet.init(),
    Ledger.init(),
    Policy.init()
  ]);
  const statuses = await Promise.all([
    User.estimatedDocumentCount(),
    Employee.estimatedDocumentCount(),
    Leave.estimatedDocumentCount(),
    Expense.estimatedDocumentCount(),
    Payslip.estimatedDocumentCount(),
    Notification.estimatedDocumentCount(),
    Timesheet.estimatedDocumentCount(),
    Ledger.estimatedDocumentCount(),
    Policy.estimatedDocumentCount()
  ]);
  modelStatus = {
    User: statuses[0],
    Employee: statuses[1],
    Leave: statuses[2],
    Expense: statuses[3],
    Payslip: statuses[4],
    Notification: statuses[5],
    Timesheet: statuses[6],
    Ledger: statuses[7],
    Policy: statuses[8]
  };
};

const seedAdmin = async () => {
  const User = require('./models/User');
  const email = process.env.ADMIN_EMAIL || 'admin@hrsystem.com';
  let user = await User.findOne({ email });
  if (!user) {
    const password = process.env.ADMIN_PASSWORD || 'Admin@123!';
    user = new User({ name: 'Administrator', email, password, role: 'admin' });
    await user.save();
  }
};

app.get('/api/health/models', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ ready: false });
    }
    await initializeModels();
    res.json({ ready: true, models: modelStatus });
  } catch (e) {
    res.status(500).json({ ready: false });
  }
});

// Server
const PORT = process.env.PORT || 5000;
if (mongoose.connection.readyState === 1) {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
} else {
  mongoose.connection.once('connected', () => {
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  });
}
