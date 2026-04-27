const express = require('express');
const router = express.Router();


const { createUser,getAllUsers, resetPassword, deleteUser } = require('./user.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');

router.post('/create-user', authenticate, authorize('ADMIN', 'DISTRICT', 'BLOCK'), createUser);
router.get('/all-users', authenticate, authorize('ADMIN', 'DISTRICT', 'BLOCK'), getAllUsers);
router.post('/reset-password', authenticate, authorize('ADMIN', 'DISTRICT', 'BLOCK'), resetPassword);
router.delete('/delete-user', authenticate, authorize('ADMIN', 'DISTRICT', 'BLOCK'), deleteUser);


module.exports = router;