const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

dotenv.config({ path: './.env' });

const User = require('../models/User');
const Installation = require('../models/Installation');
const Service = require('../models/Service');
const Notification = require('../models/Notification');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany(),
      Installation.deleteMany(),
      Service.deleteMany(),
      Notification.deleteMany(),
    ]);
    console.log('🗑️  Cleared existing data');

    // Create admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@solar.com',
      password: 'admin123',
      role: 'admin',
      phone: '+1-555-0100',
    });

    // Create 3 supervisors (use create() so pre-save password hashing runs correctly)
    const supervisors = await Promise.all([
      User.create({ name: 'John Smith', email: 'john@solar.com', password: 'password123', role: 'supervisor', phone: '+1-555-0101' }),
      User.create({ name: 'Sarah Johnson', email: 'sarah@solar.com', password: 'password123', role: 'supervisor', phone: '+1-555-0102' }),
      User.create({ name: 'Mike Davis', email: 'mike@solar.com', password: 'password123', role: 'supervisor', phone: '+1-555-0103' }),
    ]);

    console.log('👤 Created users');

    // Create sample installations
    const today = new Date();
    const installationsData = [
      {
        customerName: 'Rajesh Kumar',
        phone: '+91-98950-11001',
        address: 'MG Road, Ernakulam, Kochi, Kerala 682011',
        location: { lat: 9.9312, lng: 76.2673 },
        systemCapacity: '5KW',
        panelType: 'Monocrystalline',
        inverterModel: 'SMA Sunny Boy 5.0',
        installationDate: new Date(today.getTime() - 85 * 24 * 60 * 60 * 1000),
        supervisorId: supervisors[0]._id,
        status: 'active',
      },
      {
        customerName: 'Priya Menon',
        phone: '+91-98470-22334',
        address: 'Palayam, Thiruvananthapuram, Kerala 695001',
        location: { lat: 8.5241, lng: 76.9366 },
        systemCapacity: '3KW',
        panelType: 'Polycrystalline',
        inverterModel: 'Fronius Primo 3.0',
        installationDate: new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000),
        supervisorId: supervisors[1]._id,
        status: 'active',
      },
      {
        customerName: 'Suresh Pillai',
        phone: '+91-94470-55667',
        address: 'Round North, Thrissur, Kerala 680001',
        location: { lat: 10.5276, lng: 76.2144 },
        systemCapacity: '8KW',
        panelType: 'Monocrystalline',
        inverterModel: 'Enphase IQ8+',
        installationDate: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000),
        supervisorId: supervisors[2]._id,
        status: 'active',
      },
      {
        customerName: 'Lakshmi Nair',
        phone: '+91-97440-11223',
        address: 'Bank Road, Kozhikode, Kerala 673001',
        location: { lat: 11.2588, lng: 75.7804 },
        systemCapacity: '6KW',
        panelType: 'Thin Film',
        inverterModel: 'SolarEdge SE6000H',
        installationDate: new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000),
        supervisorId: supervisors[0]._id,
        status: 'active',
      },
      {
        customerName: 'Anoop Krishnan',
        phone: '+91-96330-44556',
        address: 'Kannur Road, Kannur, Kerala 670001',
        location: { lat: 11.8745, lng: 75.3704 },
        systemCapacity: '4KW',
        panelType: 'Monocrystalline',
        inverterModel: 'Huawei SUN2000-4KTL',
        installationDate: new Date(today.getTime() - 92 * 24 * 60 * 60 * 1000),
        supervisorId: supervisors[1]._id,
        status: 'active',
      },
    ];

    // Calculate nextServiceDate for each
    const installations = await Promise.all(
      installationsData.map(async (data) => {
        const nextServiceDate = new Date(data.installationDate);
        nextServiceDate.setDate(nextServiceDate.getDate() + 90);
        return Installation.create({ ...data, nextServiceDate });
      })
    );

    console.log('🏠 Created installations');

    // Create a completed service for the oldest installation
    await Service.create({
      installationId: installations[0]._id,
      serviceDate: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000),
      notes: 'Routine maintenance completed. Cleaned panels, checked all connections.',
      completedBy: supervisors[0]._id,
      status: 'completed',
    });

    // Sample notifications
    await Notification.insertMany([
      {
        userId: admin._id,
        message: `Service due in 2 days for Rajesh Kumar at MG Road, Kochi`,
        type: 'reminder',
        installationId: installations[0]._id,
        isRead: false,
      },
      {
        userId: supervisors[0]._id,
        message: `New installation assigned to you: Rajesh Kumar at MG Road, Kochi`,
        type: 'info',
        installationId: installations[0]._id,
        isRead: true,
      },
    ]);

    console.log('🔔 Created notifications');

    console.log('\n✅ Database seeded successfully!\n');
    console.log('📋 Login credentials:');
    console.log('   Admin:      admin@solar.com     / admin123');
    console.log('   Supervisor: john@solar.com      / password123');
    console.log('   Supervisor: sarah@solar.com     / password123');
    console.log('   Supervisor: mike@solar.com      / password123\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    process.exit(1);
  }
};

seedData();
