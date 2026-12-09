const express = require('express');
const {
  getStats,
  getDashboardEvents,
  getRecentRegistrations,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/stats', getStats);
router.get('/events', getDashboardEvents);
router.get('/recent-registrations', getRecentRegistrations);

module.exports = router;
