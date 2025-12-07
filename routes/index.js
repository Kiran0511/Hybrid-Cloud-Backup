const express = require('express');
const uploadRoutes = require('./uploadRoutes');
const filesRoutes = require('./filesRoutes');
const downloadRoutes = require('./downloadRoutes');
const restoreRoutes = require('./restoreRoutes');
const healthRoutes = require('./healthRoutes');

const router = express.Router();

// Mount all routes with specific paths
router.use(uploadRoutes);
router.use(filesRoutes);
router.use(downloadRoutes);
router.use(restoreRoutes);
router.use(healthRoutes);

// Root endpoint - must be defined after other routes to avoid conflicts
router.get('/', (req, res) => {
  res.json({
    message: 'Hybrid Cloud Backup API',
    version: '1.0.0',
    endpoints: {
      upload: 'POST /upload',
      files: 'GET /files',
      download: 'GET /download/:filename',
      restore: 'GET /restore/:filename',
      health: 'GET /health'
    }
  });
});

module.exports = router;
