const express = require('express');
const RestoreController = require('../controllers/restoreController');

const router = express.Router();

// GET /restore/:filename - Restore a file from S3 backup
router.get('/restore/:filename', RestoreController.restoreFile);

module.exports = router;
