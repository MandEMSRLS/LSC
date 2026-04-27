const express = require('express');
const router = express.Router();

const { getAdminDashboard, getAnchorDashboard, getBlockDashboard,getDistrictDashboard } = require('./dashboard.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');

router.get('/admin', authenticate, authorize('ADMIN'), getAdminDashboard);
router.get('/anchor', authenticate, authorize('ANCHOR'), getAnchorDashboard);
router.get('/block', authenticate, authorize('BLOCK'), getBlockDashboard);
router.get('/district', authenticate, authorize('DISTRICT'), getDistrictDashboard);

module.exports = router;