const express = require('express');
const { z } = require('zod');
const { authenticate } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { startSession, endSession, getActiveSessions, getMySessions } = require('./sessions.controller');

const startSessionSchema = z.object({
  vehicleId: z.string().uuid('vehicleId must be a valid UUID'),
});

const router = express.Router();

// All session routes require authentication
router.use(authenticate);

router.post('/', validate(startSessionSchema), startSession);
router.patch('/:id/exit', endSession);
router.get('/my-sessions/active', getActiveSessions);
router.get('/my-sessions', getMySessions);

module.exports = router;
