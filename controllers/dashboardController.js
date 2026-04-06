const Installation = require('../models/Installation');
const Service = require('../models/Service');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc    Admin dashboard stats
// @route   GET /api/dashboard/admin
// @access  Private/Admin
const getAdminDashboard = async (req, res) => {
  try {
    const today = new Date();
    const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [
      totalInstallations,
      activeInstallations,
      upcomingIn7Days,
      upcomingIn30Days,
      totalSupervisors,
      totalServices,
      recentInstallations,
    ] = await Promise.all([
      Installation.countDocuments(),
      Installation.countDocuments({ status: 'active' }),
      Installation.countDocuments({ nextServiceDate: { $gte: today, $lte: in7Days }, status: 'active' }),
      Installation.countDocuments({ nextServiceDate: { $gte: today, $lte: in30Days }, status: 'active' }),
      User.countDocuments({ role: 'supervisor' }),
      Service.countDocuments({ status: 'completed' }),
      Installation.find()
        .populate('supervisorId', 'name')
        .sort('-createdAt')
        .limit(5),
    ]);

    // Installations by supervisor
    const bySupGrp = await Installation.aggregate([
      { $group: { _id: '$supervisorId', count: { $sum: 1 } } },
    ]);
    const supervisorIds = bySupGrp.map((g) => g._id);
    const supervisors = await User.find({ _id: { $in: supervisorIds } }).select('name');
    const supervisorMap = {};
    supervisors.forEach((s) => (supervisorMap[s._id.toString()] = s.name));

    const installationsBySupervisor = bySupGrp.map((g) => ({
      supervisorName: supervisorMap[g._id?.toString()] || 'Unknown',
      count: g.count,
    }));

    res.json({
      totalInstallations,
      activeInstallations,
      upcomingIn7Days,
      upcomingIn30Days,
      totalSupervisors,
      totalServices,
      recentInstallations,
      installationsBySupervisor,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Supervisor dashboard stats
// @route   GET /api/dashboard/supervisor
// @access  Private/Supervisor
const getSupervisorDashboard = async (req, res) => {
  try {
    const today = new Date();
    const in7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [
      assignedTotal,
      activeAssigned,
      upcomingIn7Days,
      upcomingIn30Days,
      completedServices,
      recentServices,
      upcomingInstallations,
    ] = await Promise.all([
      Installation.countDocuments({ supervisorId: req.user._id }),
      Installation.countDocuments({ supervisorId: req.user._id, status: 'active' }),
      Installation.countDocuments({
        supervisorId: req.user._id,
        nextServiceDate: { $gte: today, $lte: in7Days },
        status: 'active',
      }),
      Installation.countDocuments({
        supervisorId: req.user._id,
        nextServiceDate: { $gte: today, $lte: in30Days },
        status: 'active',
      }),
      Service.countDocuments({ completedBy: req.user._id, status: 'completed' }),
      Service.find({ completedBy: req.user._id })
        .populate('installationId', 'customerName address')
        .sort('-serviceDate')
        .limit(5),
      Installation.find({
        supervisorId: req.user._id,
        nextServiceDate: { $gte: today, $lte: in30Days },
        status: 'active',
      })
        .sort('nextServiceDate')
        .limit(5),
    ]);

    res.json({
      assignedTotal,
      activeAssigned,
      upcomingIn7Days,
      upcomingIn30Days,
      completedServices,
      recentServices,
      upcomingInstallations,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { getAdminDashboard, getSupervisorDashboard };
