const express = require('express');
const router = express.Router();
const {
  createInstallation,
  getInstallations,
  getInstallation,
  updateInstallation,
  deleteInstallation,
  getUpcomingServices,
  getMapInstallations,
} = require('../controllers/installationController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/upcoming', getUpcomingServices);
router.get('/map', getMapInstallations);

router
  .route('/')
  .get(getInstallations)
  .post(createInstallation);

router
  .route('/:id')
  .get(getInstallation)
  .put(authorize('admin'), updateInstallation)
  .delete(authorize('admin'), deleteInstallation);

module.exports = router;
