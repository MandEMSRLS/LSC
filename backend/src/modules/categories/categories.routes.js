const express = require('express');
const router = express.Router();

const { addCategory , updateCategory, deleteCategory,getCategories  } = require('./categories.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');


router.post('/add-category', authenticate, authorize('ADMIN'), addCategory);
router.put('/update-category', authenticate, authorize('ADMIN'), updateCategory);
router.delete('/delete-category', authenticate, authorize('ADMIN'), deleteCategory);
router.get('/categories', authenticate, authorize('ADMIN','ANCHOR'), getCategories);



module.exports = router;