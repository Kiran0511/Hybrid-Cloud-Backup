// server.js - Hybrid Cloud Backup API
const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Serve static files and frontend
app.use('/static', express.static(path.join(__dirname, 'views')));

// Frontend route
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// Admin route
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'admin.html'));
});

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Hybrid Cloud Backup API',
    version: '1.0.0',
    endpoints: {
      dashboard: 'GET /dashboard - Web Interface',
      admin: 'GET /admin - Admin Dashboard',
      upload: 'POST /upload',
      files: 'GET /files',
      download: 'GET /download/:filename',
      restore: 'GET /restore/:filename',
      health: 'GET /health'
    }
  });
});

// Mount modular routes
console.log('Loading health routes...');
const healthRoutes = require('./routes/healthRoutes');
app.use(healthRoutes);
console.log('✅ Health routes mounted');

console.log('Loading upload routes...');
const uploadRoutes = require('./routes/uploadRoutes');
app.use(uploadRoutes);
console.log('✅ Upload routes mounted');

console.log('Loading files routes...');
const filesRoutes = require('./routes/filesRoutes');
app.use(filesRoutes);
console.log('✅ Files routes mounted');

console.log('Loading download routes...');
const downloadRoutes = require('./routes/downloadRoutes');
app.use(downloadRoutes);
console.log('✅ Download routes mounted');

console.log('Loading restore routes...');
const restoreRoutes = require('./routes/restoreRoutes');
app.use(restoreRoutes);
console.log('✅ Restore routes mounted');

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

app.listen(PORT, () => {
  console.log(`✅ Hybrid Cloud Backup Server running at http://localhost:${PORT}`);
  
  // Test connections after server starts
  setTimeout(async () => {
    try {
      // Test Supabase connection
      const { testSupabaseConnection } = require('./utils/supabaseUtil');
      console.log('🔍 Testing Supabase connection...');
      const supabaseConnected = await testSupabaseConnection();
      if (!supabaseConnected) {
        console.warn('⚠️ Supabase connection failed - will use local fallback');
      }
      
      // Test Nextcloud connection
      const { testNextcloudConnection } = require('./utils/nextcloudUtil');
      console.log('🔍 Testing Nextcloud connection...');
      const nextcloudConnected = await testNextcloudConnection();
      if (!nextcloudConnected) {
        console.warn('⚠️ Nextcloud connection failed - will use local storage only');
      }
      
    } catch (err) {
      console.warn('⚠️ Connection tests failed:', err.message);
    }
  }, 2000);
});
