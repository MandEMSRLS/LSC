const express = require('express');
const router = express.Router();

const { getDistrictBlock, getDistrictBlockByID, getServices,getAllServices, addnewServices,updateService,deleteService } = require('./public.controller');
const { authenticate, authorize } = require('../auth/auth.middleware');

//  PUBLIC API
router.get('/getDistrictBlock', getDistrictBlock);
router.get('/getDistrictBlockByID', authenticate, authorize('ANCHOR','BLOCK','DISTRICT'), getDistrictBlockByID);
router.get('/services', getServices);
router.get('/all-services', getAllServices);
router.post('/create-service', authenticate, authorize('ADMIN'), addnewServices);
router.put('/update-service', authenticate, authorize('ADMIN'), updateService);
router.delete('/delete-service', authenticate, authorize('ADMIN'), deleteService);



module.exports = router;




