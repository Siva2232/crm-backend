const express = require('express');
const router = express.Router();
const { getAdminDashboard, getSupervisorDashboard } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

router.get('/admin', protect, authorize('admin'), getAdminDashboard);
router.get('/supervisor', protect, authorize('supervisor'), getSupervisorDashboard);

module.exports = router;
