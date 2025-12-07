const express = require('express');
const FilesController = require('../controllers/filesController');

const router = express.Router();

// GET /files - List all uploaded files
router.get('/files', FilesController.listFiles);

module.exports = router;
