const axios = require('axios');
const path = require('path');
require('dotenv').config();

// Nextcloud configuration
const NEXTCLOUD_CONFIG = {
  url: process.env.NEXTCLOUD_URL,
  username: process.env.NEXTCLOUD_USERNAME,
  password: process.env.NEXTCLOUD_PASSWORD,
  basePath: process.env.NEXTCLOUD_BASE_PATH || '/private-storage'
};

// Create axios instance with basic auth
const nextcloudClient = axios.create({
  baseURL: `${NEXTCLOUD_CONFIG.url}/remote.php/dav/files/${NEXTCLOUD_CONFIG.username}`,
  auth: {
    username: NEXTCLOUD_CONFIG.username,
    password: NEXTCLOUD_CONFIG.password
  },
  timeout: 30000 // 30 seconds timeout
});

/**
 * Test Nextcloud connection
 */
async function testNextcloudConnection() {
  try {
    console.log('🔍 Testing Nextcloud connection...');
    const response = await nextcloudClient.get(NEXTCLOUD_CONFIG.basePath);
    console.log('✅ Nextcloud connection successful');
    return true;
  } catch (error) {
    console.error('❌ Nextcloud connection failed:', error.message);
    return false;
  }
}

/**
 * Create directory in Nextcloud if it doesn't exist
 */
async function createDirectory(dirPath) {
  try {
    const fullPath = path.posix.join(NEXTCLOUD_CONFIG.basePath, dirPath);
    await nextcloudClient.request({
      method: 'MKCOL',
      url: fullPath
    });
    console.log(`✅ Created Nextcloud directory: ${fullPath}`);
    return true;
  } catch (error) {
    if (error.response && error.response.status === 405) {
      // Directory already exists
      return true;
    }
    console.error('❌ Failed to create Nextcloud directory:', error.message);
    return false;
  }
}

/**
 * Upload file to Nextcloud
 */
async function uploadToNextcloud(filename, fileBuffer) {
  try {
    const filePath = path.posix.join(NEXTCLOUD_CONFIG.basePath, filename);
    
    // Ensure base directory exists
    await createDirectory('');
    
    console.log(`📤 Uploading to Nextcloud: ${filePath}`);
    
    const response = await nextcloudClient.put(filePath, fileBuffer, {
      headers: {
        'Content-Type': 'application/octet-stream'
      }
    });
    
    console.log(`✅ File uploaded to Nextcloud: ${filename}`);
    return {
      success: true,
      path: filePath,
      size: fileBuffer.length
    };
    
  } catch (error) {
    console.error('❌ Nextcloud upload failed:', error.message);
    throw new Error(`Nextcloud upload failed: ${error.message}`);
  }
}

/**
 * Upload metadata JSON to Nextcloud
 */
async function uploadMetadataToNextcloud(filename, metadata) {
  try {
    const metadataFilename = `${filename}.json`;
    const metadataBuffer = Buffer.from(JSON.stringify(metadata, null, 2));
    
    return await uploadToNextcloud(metadataFilename, metadataBuffer);
  } catch (error) {
    console.error('❌ Nextcloud metadata upload failed:', error.message);
    throw new Error(`Nextcloud metadata upload failed: ${error.message}`);
  }
}

/**
 * Download file from Nextcloud
 */
async function downloadFromNextcloud(filename) {
  try {
    const filePath = path.posix.join(NEXTCLOUD_CONFIG.basePath, filename);
    
    console.log(`📥 Downloading from Nextcloud: ${filePath}`);
    
    const response = await nextcloudClient.get(filePath, {
      responseType: 'arraybuffer'
    });
    
    console.log(`✅ File downloaded from Nextcloud: ${filename}`);
    return Buffer.from(response.data);
    
  } catch (error) {
    console.error('❌ Nextcloud download failed:', error.message);
    throw new Error(`Nextcloud download failed: ${error.message}`);
  }
}

/**
 * Check if file exists in Nextcloud
 */
async function fileExistsInNextcloud(filename) {
  try {
    const filePath = path.posix.join(NEXTCLOUD_CONFIG.basePath, filename);
    await nextcloudClient.head(filePath);
    return true;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return false;
    }
    throw error;
  }
}

/**
 * Delete file from Nextcloud
 */
async function deleteFromNextcloud(filename) {
  try {
    const filePath = path.posix.join(NEXTCLOUD_CONFIG.basePath, filename);
    
    console.log(`🗑️ Deleting from Nextcloud: ${filePath}`);
    
    await nextcloudClient.delete(filePath);
    
    console.log(`✅ File deleted from Nextcloud: ${filename}`);
    return true;
    
  } catch (error) {
    console.error('❌ Nextcloud deletion failed:', error.message);
    throw new Error(`Nextcloud deletion failed: ${error.message}`);
  }
}

/**
 * List files in Nextcloud directory
 */
async function listNextcloudFiles() {
  try {
    const response = await nextcloudClient.request({
      method: 'PROPFIND',
      url: NEXTCLOUD_CONFIG.basePath,
      headers: {
        'Depth': '1',
        'Content-Type': 'application/xml'
      }
    });
    
    // Parse WebDAV response (simplified)
    // In a production environment, you'd want to properly parse the XML
    console.log('📁 Listed Nextcloud files');
    return response.data;
    
  } catch (error) {
    console.error('❌ Nextcloud file listing failed:', error.message);
    throw new Error(`Nextcloud file listing failed: ${error.message}`);
  }
}

module.exports = {
  testNextcloudConnection,
  uploadToNextcloud,
  uploadMetadataToNextcloud,
  downloadFromNextcloud,
  fileExistsInNextcloud,
  deleteFromNextcloud,
  listNextcloudFiles,
  createDirectory
};
