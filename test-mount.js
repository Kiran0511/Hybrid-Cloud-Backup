// Test mounting routes one by one to isolate the problem
const express = require('express');
require('dotenv').config();

const app = express();
app.use(express.json());

console.log('Starting individual route tests...');

try {
  console.log('Testing health routes...');
  const healthRoutes = require('./routes/healthRoutes');
  app.use(healthRoutes);
  console.log('✅ Health routes mounted successfully');
} catch (error) {
  console.error('❌ Health routes failed:', error.message);
  process.exit(1);
}

try {
  console.log('Testing upload routes...');
  const uploadRoutes = require('./routes/uploadRoutes');
  app.use(uploadRoutes);
  console.log('✅ Upload routes mounted successfully');
} catch (error) {
  console.error('❌ Upload routes failed:', error.message);
  process.exit(1);
}

try {
  console.log('Testing files routes...');
  const filesRoutes = require('./routes/filesRoutes');
  app.use(filesRoutes);
  console.log('✅ Files routes mounted successfully');
} catch (error) {
  console.error('❌ Files routes failed:', error.message);
  process.exit(1);
}

try {
  console.log('Testing download routes...');
  const downloadRoutes = require('./routes/downloadRoutes');
  app.use(downloadRoutes);
  console.log('✅ Download routes mounted successfully');
} catch (error) {
  console.error('❌ Download routes failed:', error.message);
  process.exit(1);
}

try {
  console.log('Testing restore routes...');
  const restoreRoutes = require('./routes/restoreRoutes');
  app.use(restoreRoutes);
  console.log('✅ Restore routes mounted successfully');
} catch (error) {
  console.error('❌ Restore routes failed:', error.message);
  process.exit(1);
}

app.listen(3003, () => {
  console.log('🎉 All routes mounted successfully! Server running on port 3003');
});
