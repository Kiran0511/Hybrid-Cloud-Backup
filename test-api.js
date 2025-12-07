// Quick test script for download and restore functionality
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';

async function testAPI() {
  console.log('🧪 Starting API Tests...\n');

  try {
    // Test 1: Health Check
    console.log('1️⃣ Testing Health Check...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log(`✅ Health Status: ${healthResponse.data.status}`);
    console.log(`📊 Services: Confidential Module=${healthResponse.data.services.confidentialModule}, S3=${healthResponse.data.services.s3Connection}\n`);

    // Test 2: List Files
    console.log('2️⃣ Testing File List...');
    const filesResponse = await axios.get(`${BASE_URL}/files`);
    console.log(`✅ Found ${filesResponse.data.count} files from ${filesResponse.data.source}`);
    
    if (filesResponse.data.files.length > 0) {
      const firstFile = filesResponse.data.files[0];
      console.log(`📁 First file: "${firstFile.filename}" (stored as: "${firstFile.storedFilename}")`);
      console.log(`🔗 Download URL: ${firstFile.downloadUrl}`);
      console.log(`💾 S3 Status: ${firstFile.s3BackupStatus}\n`);

      // Test 3: Download File
      console.log('3️⃣ Testing File Download...');
      try {
        const downloadResponse = await axios.get(`${BASE_URL}/download/${firstFile.storedFilename}`, {
          responseType: 'arraybuffer'
        });
        console.log(`✅ Download successful: ${downloadResponse.data.byteLength} bytes`);
        console.log(`📄 Content-Type: ${downloadResponse.headers['content-type']}`);
        console.log(`📎 Content-Disposition: ${downloadResponse.headers['content-disposition']}\n`);
      } catch (downloadError) {
        console.log(`❌ Download failed: ${downloadError.response?.data?.error || downloadError.message}\n`);
      }

      // Test 4: Restore File
      console.log('4️⃣ Testing File Restore...');
      try {
        const restoreResponse = await axios.get(`${BASE_URL}/restore/${firstFile.storedFilename}`);
        console.log(`✅ Restore response: ${restoreResponse.data.message}`);
        console.log(`🔄 Status: ${restoreResponse.data.status}\n`);
      } catch (restoreError) {
        console.log(`❌ Restore failed: ${restoreError.response?.data?.error || restoreError.message}\n`);
      }
    } else {
      console.log('ℹ️ No files found. Upload a file first to test download and restore.\n');
    }

    // Test 5: Error Handling - Non-existent file
    console.log('5️⃣ Testing Error Handling...');
    try {
      await axios.get(`${BASE_URL}/download/nonexistent_file.pdf`);
    } catch (error) {
      console.log(`✅ 404 Error handled correctly: ${error.response?.data?.error || error.message}`);
    }

    try {
      await axios.get(`${BASE_URL}/restore/nonexistent_file.pdf`);
    } catch (error) {
      console.log(`✅ Restore error handled correctly: ${error.response?.data?.error || error.message}`);
    }

    console.log('\n🎉 All tests completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Make sure both servers are running:');
      console.log('   Terminal 1: node confidentialModule.js');
      console.log('   Terminal 2: node server.js');
    }
  }
}

// Run tests
testAPI();
