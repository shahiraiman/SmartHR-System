const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('../models/User');
const Employee = require('../models/Employee');
const Policy = require('../models/Policy');
const Timesheet = require('../models/Timesheet');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/hrsystem');
  console.log('Connected to MongoDB');

  // Ensure policies
  await Policy.updateOne(
    { policy_type: 'TAX' },
    { $set: { rules: { flat_rate: 0.1 } } },
    { upsert: true }
  );
  await Policy.updateOne(
    { policy_type: 'OVERTIME' },
    { $set: { rules: { rate: 1.5 } } },
    { upsert: true }
  );
  console.log('Policies ensured');

  const user = await User.findOne({});
  if (!user) {
    console.log('No users found. Please create a user first via /api/auth/register');
    process.exit(0);
  }
  console.log('Using user:', user._id.toString(), user.email);

  await Employee.updateOne(
    { user: user._id },
    {
      $set: {
        bank_account_details: { account_number: '123456789', bank_name: 'Demo Bank', routing_number: '000111' },
        tax_information: { tax_id: 'TAX-0001', country: 'US' },
        compensation: { base_salary: 4000, allowances: { housing: 500, transport: 150 } },
        active: true
      }
    },
    { upsert: true }
  );
  console.log('Employee ensured for user');

  const pay_period = process.argv[2] || '2025-10';
  await Timesheet.updateOne(
    { employee: user._id, pay_period },
    { $set: { overtime_hours: 10, unpaid_leave_days: 1 } },
    { upsert: true }
  );
  console.log('Timesheet ensured for period', pay_period);

  await mongoose.disconnect();
  console.log('Seed completed');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});