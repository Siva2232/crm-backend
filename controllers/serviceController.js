const Service = require('../models/Service');
const Installation = require('../models/Installation');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Helper: calculate next service date (+90 days)
const calcNextServiceDate = (fromDate) => {
  const d = new Date(fromDate);
  d.setDate(d.getDate() + 90);
  return d;
};

// @desc    Create service record (complete a service)
// @route   POST /api/services
// @access  Private
const createService = async (req, res) => {
  try {
    const { installationId, serviceDate, notes, status } = req.body;

    const service = await Service.create({
      installationId,
      serviceDate,
      notes,
      status: status || 'completed',
      completedBy: req.user._id,
      images: req.files ? req.files.map((f) => `/uploads/${f.filename}`) : [],
    });

    // Update installation nextServiceDate
    const installation = await Installation.findById(installationId);
    if (installation) {
      installation.nextServiceDate = calcNextServiceDate(serviceDate);
      await installation.save();

      // Notify all admins
      const admins = await User.find({ role: 'admin' });
      const serviceDateFormatted = new Date(serviceDate).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
      });
      const notifPromises = admins.map((admin) =>
        Notification.create({
          userId: admin._id,
          message: `✅ Service completed by ${req.user.name} for ${installation.customerName} at ${installation.address} on ${serviceDateFormatted}`,
          type: 'success',
          installationId: installation._id,
        })
      );
      await Promise.all(notifPromises);
    }

    const populated = await Service.findById(service._id)
      .populate('installationId', 'customerName address phone')
      .populate('completedBy', 'name email');

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get services (filtered by role; optionally by installationId)
// @route   GET /api/services
// @access  Private
const getServices = async (req, res) => {
  try {
    const query = {};
    if (req.query.installationId) query.installationId = req.query.installationId;
    if (req.user.role === 'supervisor') query.completedBy = req.user._id;

    const services = await Service.find(query)
      .populate('installationId', 'customerName address phone')
      .populate('completedBy', 'name email')
      .sort('-serviceDate');

    res.json(services);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single service
// @route   GET /api/services/:id
// @access  Private
const getService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
      .populate('installationId', 'customerName address phone systemCapacity')
      .populate('completedBy', 'name email');

    if (!service) return res.status(404).json({ message: 'Service not found' });
    res.json(service);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { createService, getServices, getService };
