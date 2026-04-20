const express = require('express');
const { authenticate } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { addVehicleSchema } = require('../validators');
const { listVehicles, addVehicle, deleteVehicle } = require('./vehicles.controller');

const router = express.Router();

// All vehicle routes require authentication
router.use(authenticate);

router.get('/', listVehicles);
router.post('/', validate(addVehicleSchema), addVehicle);
router.delete('/:id', deleteVehicle);

module.exports = router;
