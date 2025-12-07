const express = require('express');
const DownloadController = require('../controllers/downloadController');

const router = express.Router();

// GET /download/:filename - Download and decrypt a file
router.get('/download/:filename', DownloadController.downloadFile);

module.exports = router;
