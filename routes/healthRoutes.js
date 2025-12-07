const express = require('express');
const HealthController = require('../controllers/healthController');

const router = express.Router();

// GET /health - Check system health
router.get('/health', HealthController.checkHealth);

module.exports = router;
