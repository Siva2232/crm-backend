const Installation = require('../models/Installation');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Helper: calculate next service date (+90 days)
const calcNextServiceDate = (fromDate) => {
  const d = new Date(fromDate);
  d.setDate(d.getDate() + 90);
  return d;
};

// @desc    Create installation
// @route   POST /api/installations
// @access  Private/Admin
const createInstallation = async (req, res) => {
  try {
    const data = { ...req.body };
    // If a supervisor creates an installation, auto-assign themselves
    if (req.user.role === 'supervisor') {
      data.supervisorId = req.user._id;
    }
    data.nextServiceDate = calcNextServiceDate(data.installationDate);

    const installation = await Installation.create(data);
    const populated = await Installation.findById(installation._id).populate(
      'supervisorId',
      'name email phone'
    );

    if (req.user.role === 'supervisor') {
      // Supervisor created — notify all admins
      const admins = await User.find({ role: 'admin' });
      await Promise.all(
        admins.map((admin) =>
          Notification.create({
            userId: admin._id,
            message: `📋 New installation created by ${req.user.name}: ${installation.customerName} at ${installation.address}`,
            type: 'info',
            installationId: installation._id,
          })
        )
      );
    } else {
      // Admin created — notify the assigned supervisor
      await Notification.create({
        userId: installation.supervisorId,
        message: `New installation assigned to you: ${installation.customerName} at ${installation.address}`,
        type: 'info',
        installationId: installation._id,
      });
    }

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all installations (admin sees all; supervisor sees assigned)
// @route   GET /api/installations
// @access  Private
const getInstallations = async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'supervisor') {
      query.supervisorId = req.user._id;
    }

    // Search/filter support
    if (req.query.status) query.status = req.query.status;
    if (req.query.search) {
      query.$or = [
        { customerName: { $regex: req.query.search, $options: 'i' } },
        { address: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const installations = await Installation.find(query)
      .populate('supervisorId', 'name email phone')
      .sort('-createdAt');

    res.json(installations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single installation
// @route   GET /api/installations/:id
// @access  Private
const getInstallation = async (req, res) => {
  try {
    const installation = await Installation.findById(req.params.id).populate(
      'supervisorId',
      'name email phone'
    );
    if (!installation) return res.status(404).json({ message: 'Installation not found' });

    // Supervisors can only view their own
    if (
      req.user.role === 'supervisor' &&
      installation.supervisorId._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(installation);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update installation
// @route   PUT /api/installations/:id
// @access  Private/Admin
const updateInstallation = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.installationDate) {
      data.nextServiceDate = calcNextServiceDate(data.installationDate);
    }

    const installation = await Installation.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    }).populate('supervisorId', 'name email phone');

    if (!installation) return res.status(404).json({ message: 'Installation not found' });

    res.json(installation);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete installation
// @route   DELETE /api/installations/:id
// @access  Private/Admin
const deleteInstallation = async (req, res) => {
  try {
    const installation = await Installation.findByIdAndDelete(req.params.id);
    if (!installation) return res.status(404).json({ message: 'Installation not found' });
    res.json({ message: 'Installation deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get upcoming services (within next 30 days)
// @route   GET /api/installations/upcoming
// @access  Private
const getUpcomingServices = async (req, res) => {
  try {
    const today = new Date();
    const in30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    const query = {
      nextServiceDate: { $gte: today, $lte: in30Days },
      status: 'active',
    };
    if (req.user.role === 'supervisor') {
      query.supervisorId = req.user._id;
    }

    const installations = await Installation.find(query)
      .populate('supervisorId', 'name email phone')
      .sort('nextServiceDate');

    res.json(installations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all installations with location for map
// @route   GET /api/installations/map
// @access  Private
const getMapInstallations = async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'supervisor') {
      query.supervisorId = req.user._id;
    }

    const installations = await Installation.find(query)
      .populate('supervisorId', 'name')
      .select('customerName address location status nextServiceDate supervisorId systemCapacity');

    res.json(installations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createInstallation,
  getInstallations,
  getInstallation,
  updateInstallation,
  deleteInstallation,
  getUpcomingServices,
  getMapInstallations,
};
