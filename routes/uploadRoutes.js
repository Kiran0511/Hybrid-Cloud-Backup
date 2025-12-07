const express = require('express');
const multer = require('multer');
const UploadController = require('../controllers/uploadController');

const router = express.Router();

// Set up multer for handling file uploads
const upload = multer({ storage: multer.memoryStorage() });

// POST /upload - Upload and encrypt a file
router.post('/upload', upload.single('file'), UploadController.uploadFile);

module.exports = router;
