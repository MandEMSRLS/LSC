const express = require('express');
const router = express.Router();

const { createLSC, getlSC, getLSCById,updateLSC, updateStatus } = require('./lsc.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');

router.post('/create-lsc', authenticate, authorize('ANCHOR', 'ADMIN', 'BLOCK', 'DISTRICT'), createLSC);
router.get('/get-lscs', authenticate, authorize('ANCHOR', 'ADMIN', 'BLOCK', 'DISTRICT'), getlSC);
router.get('/:id', authenticate, authorize('ANCHOR', 'ADMIN', 'BLOCK', 'DISTRICT'), getLSCById);
router.put('/:id', authenticate, authorize('ANCHOR'), updateLSC);
router.put('/:id/status', authenticate, authorize('ANCHOR', 'ADMIN', 'BLOCK', 'DISTRICT'), updateStatus);




module.exports = router;




