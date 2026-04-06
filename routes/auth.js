const express = require('express');
const router = express.Router();
const {
  login,
  register,
  getMe,
  getSupervisors,
  getUsers,
  updateUser,
  deleteUser,
  updateProfile,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

router.post('/login', login);
router.post('/register', protect, authorize('admin'), register);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.get('/supervisors', protect, getSupervisors);
router.get('/users', protect, authorize('admin'), getUsers);
router.put('/users/:id', protect, authorize('admin'), updateUser);
router.delete('/users/:id', protect, authorize('admin'), deleteUser);

module.exports = router;
