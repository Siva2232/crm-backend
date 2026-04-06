const cron = require('node-cron');
const Installation = require('../models/Installation');
const Notification = require('../models/Notification');
const User = require('../models/User');

const reminderJob = () => {
  // Run every day at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('⏰ Running daily service reminder check...');
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const in3Days = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);

      const installationsDue = await Installation.find({
        nextServiceDate: { $gte: today, $lte: in3Days },
        status: 'active',
      }).populate('supervisorId', 'name email');

      if (installationsDue.length === 0) {
        console.log('✅ No upcoming service reminders today.');
        return;
      }

      const admins = await User.find({ role: 'admin' });

      for (const installation of installationsDue) {
        const msLeft = new Date(installation.nextServiceDate) - today;
        const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
        const message =
          daysLeft === 0
            ? `⚠️ Service is DUE TODAY for ${installation.customerName} at ${installation.address}`
            : `🔔 Service due in ${daysLeft} day(s) for ${installation.customerName} at ${installation.address}`;

        const type = daysLeft === 0 ? 'warning' : 'reminder';

        // Upsert to avoid duplicate notifications on same day
        const notifData = { type, installationId: installation._id };

        if (installation.supervisorId) {
          await Notification.findOneAndUpdate(
            {
              userId: installation.supervisorId._id,
              installationId: installation._id,
              message,
              isRead: false,
            },
            { userId: installation.supervisorId._id, message, ...notifData },
            { upsert: true, new: true }
          );
        }

        for (const admin of admins) {
          await Notification.findOneAndUpdate(
            { userId: admin._id, installationId: installation._id, message, isRead: false },
            { userId: admin._id, message, ...notifData },
            { upsert: true, new: true }
          );
        }
      }

      console.log(`✅ Processed ${installationsDue.length} reminder(s).`);
    } catch (error) {
      console.error('❌ Reminder job error:', error.message);
    }
  });

  console.log('📅 Daily reminder cron job scheduled (08:00 AM)');
};

module.exports = reminderJob;
