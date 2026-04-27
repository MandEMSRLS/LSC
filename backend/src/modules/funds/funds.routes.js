const express = require('express');
const router = express.Router();

const {  addLscFunds, getfundsSources } = require('./funds.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');


router.post('/add-funds', authenticate, authorize('ANCHOR'), addLscFunds);
router.get('/funds-sources', authenticate, authorize('ADMIN','ANCHOR'), getfundsSources);

module.exports = router;