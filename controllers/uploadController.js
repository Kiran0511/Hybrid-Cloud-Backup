const axios = require('axios');
const path = require('path');
const { uploadToS3 } = require('../utils/s3Util');
const { uploadToNextcloud, uploadMetadataToNextcloud } = require('../utils/nextcloudUtil');
const { createFileMetadata, updateS3BackupStatus } = require('../utils/supabaseUtil');

class UploadController {
  // Handle file upload and encryption
  static async uploadFile(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const originalFileName = req.file.originalname;
      const fileBuffer = req.file.buffer;
      
      // Create a unique filename with timestamp to prevent duplicates
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileExtension = path.extname(originalFileName);
      const baseName = path.basename(originalFileName, fileExtension);
      const uniqueFileName = `${baseName}_${timestamp}${fileExtension}`;

      // Send raw buffer to confidential module for encryption
      const response = await axios.post('http://localhost:5001/encrypt', fileBuffer, {
        headers: { 'Content-Type': 'application/octet-stream' },
        responseType: 'json'
      });

      // Extract all encryption components from the new response format
      const { encryptedKey, encryptedData, iv } = response.data;
      
      // Create a metadata object that includes all encryption info
      const encryptionMetadata = {
        encryptedKey,
        encryptedData,
        iv,
        originalFileName: uniqueFileName, // Use unique filename
        originalName: originalFileName,   // Keep original name for reference
        fileSize: fileBuffer.length,
        timestamp: new Date().toISOString(),
        s3BackupStatus: 'pending'
      };

      // Save metadata to Supabase
      try {
        await createFileMetadata(encryptionMetadata);
        console.log(`✅ Metadata saved to Supabase for "${uniqueFileName}" (original: "${originalFileName}")`);
      } catch (supabaseError) {
        console.error(`Failed to save metadata to Supabase:`, supabaseError.message);
        
        // If it's a duplicate key error, try to update existing record instead
        if (supabaseError.message.includes('duplicate key value violates unique constraint')) {
          try {
            const { updateFileMetadata } = require('../utils/supabaseUtil');
            await updateFileMetadata(uniqueFileName, encryptionMetadata);
            console.log(`✅ Existing metadata updated in Supabase for "${uniqueFileName}"`);
          } catch (updateError) {
            console.error(`Failed to update existing metadata:`, updateError.message);
            return res.status(500).json({ error: 'Failed to save metadata' });
          }
        } else {
          return res.status(500).json({ error: 'Failed to save metadata' });
        }
      }

      // Save encrypted data as binary
      const encryptedBuffer = Buffer.from(encryptedData, 'base64');

      // Upload to Nextcloud (primary storage)
      try {
        await uploadToNextcloud(uniqueFileName, encryptedBuffer);
        await uploadMetadataToNextcloud(uniqueFileName, encryptionMetadata);
        console.log(`☁️ File and metadata uploaded to Nextcloud: ${uniqueFileName}`);
      } catch (nextcloudError) {
        console.error(`Nextcloud upload failed for "${uniqueFileName}":`, nextcloudError.message);
        return res.status(500).json({ error: 'Failed to upload to Nextcloud storage' });
      }

      // Optional: Log metadata to console
      console.log(`File "${originalFileName}" uploaded as "${uniqueFileName}" and encrypted.`);

      // Upload to S3 for backup (using buffer instead of file path)
      try {
        // Create a temporary file path for S3 upload function
        const tempFileName = `temp_${uniqueFileName}`;
        await uploadToS3(encryptedBuffer, uniqueFileName, tempFileName);
        // Update S3 backup status in Supabase
        try {
          await updateS3BackupStatus(uniqueFileName, 'completed');
          console.log(`✅ File "${uniqueFileName}" successfully backed up to S3 and status updated.`);
        } catch (supabaseUpdateError) {
          console.error(`Failed to update S3 status in Supabase for "${uniqueFileName}":`, supabaseUpdateError.message);
        }
      } catch (s3Error) {
        console.error(`S3 upload failed for "${uniqueFileName}":`, {
          message: s3Error.message || 'Unknown S3 error',
          code: s3Error.code,
          statusCode: s3Error.$metadata?.httpStatusCode
        });
        // Update S3 backup status to failed
        try {
          await updateS3BackupStatus(uniqueFileName, 'failed');
          console.log(`❌ S3 backup status marked as failed for "${uniqueFileName}"`);
        } catch (supabaseUpdateError) {
          console.error(`Failed to update S3 status to failed in Supabase for "${uniqueFileName}":`, supabaseUpdateError.message);
        }
        // Continue anyway - file is still safely stored in Nextcloud
      }

      res.status(200).json({ 
        message: 'File uploaded and encrypted successfully.',
        originalFileName: originalFileName,
        storedFileName: uniqueFileName,
        uploadTime: encryptionMetadata.timestamp
      });

    } catch (err) {
      console.error('Upload failed:', err.message);
      res.status(500).json({ error: 'Upload failed' });
    }
  }
}

module.exports = UploadController;
