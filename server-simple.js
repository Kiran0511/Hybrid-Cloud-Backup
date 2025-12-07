// Simplified server to test route mounting step by step
const express = require('express');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = 3000;

// Ensure private_storage directory exists
const privateStoragePath = path.join(__dirname, 'private_storage');
if (!fs.existsSync(privateStoragePath)) {
  fs.mkdirSync(privateStoragePath, { recursive: true });
}

// Middleware
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Hybrid Cloud Backup API',
    version: '1.0.0',
    status: 'simplified version'
  });
});

// Test each route one by one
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
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
