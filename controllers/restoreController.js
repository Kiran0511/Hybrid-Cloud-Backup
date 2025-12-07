const { downloadFromS3 } = require('../utils/s3Util');
const { getFileMetadata } = require('../utils/supabaseUtil');
const { uploadToNextcloud, uploadMetadataToNextcloud, fileExistsInNextcloud } = require('../utils/nextcloudUtil');

class RestoreController {
  // Restore a file from S3 if missing from private cloud
  static async restoreFile(req, res) {
    try {
      const filename = req.params.filename;
      
      // Check if file already exists in Nextcloud
      const nextcloudFileExists = await fileExistsInNextcloud(filename);
      const nextcloudMetadataExists = await fileExistsInNextcloud(`${filename}.json`);
      
      if (nextcloudFileExists && nextcloudMetadataExists) {
        return res.status(200).json({ 
          message: 'File already exists in Nextcloud storage',
          status: 'already_available' 
        });
      }

      // Get metadata from Supabase (not S3)
      let metadata;
      try {
        metadata = await getFileMetadata(filename);
        if (!metadata) {
          return res.status(404).json({ 
            error: 'File metadata not found in database',
            details: `No metadata record found for file: ${filename}` 
          });
        }
        console.log('✅ File metadata retrieved from Supabase:', metadata.original_filename);
      } catch (dbError) {
        console.error('Database error:', dbError);
        return res.status(500).json({ 
          error: 'Failed to retrieve file metadata from database',
          details: dbError.message 
        });
      }

      // Create metadata object from Supabase data
      const localMetadata = {
        originalFileName: metadata.original_filename,
        originalName: metadata.display_name,
        encryptedKey: metadata.encrypted_key,
        encryptedData: metadata.encrypted_data,
        iv: metadata.iv,
        fileSize: metadata.file_size,
        timestamp: metadata.upload_timestamp,
        storageLocation: metadata.storage_location,
        s3BackupStatus: metadata.s3_backup_status
      };

      // Try to restore encrypted file from S3
      let encryptedFileBuffer;
      try {
        encryptedFileBuffer = await downloadFromS3(filename);
        console.log(`✅ Encrypted file downloaded from S3: ${filename}`);
      } catch (s3Error) {
        console.error('S3 download error:', s3Error);
        return res.status(404).json({ 
          error: 'Encrypted file not found in S3 backup',
          details: s3Error.message 
        });
      }

      // Upload files to Nextcloud
      try {
        // Upload metadata to Nextcloud
        const metadataBuffer = Buffer.from(JSON.stringify(localMetadata, null, 2));
        await uploadToNextcloud(`${filename}.json`, metadataBuffer);
        console.log(`✅ Metadata restored to Nextcloud: ${filename}.json`);
        
        // Upload encrypted file to Nextcloud
        await uploadToNextcloud(filename, encryptedFileBuffer);
        console.log(`✅ Encrypted file restored to Nextcloud: ${filename}`);
      } catch (nextcloudError) {
        console.error('Nextcloud restore error:', nextcloudError);
        return res.status(500).json({ 
          error: 'Failed to restore file to Nextcloud',
          details: nextcloudError.message 
        });
      }

      console.log(`✅ File "${filename}" successfully restored from S3 backup to Nextcloud storage`);
      
      res.status(200).json({ 
        message: 'File successfully restored from S3 backup to Nextcloud storage',
        status: 'restored',
        filename: filename,
        displayName: metadata.display_name,
        source: 'hybrid_backup',
        restoredTo: ['nextcloud'],
        timestamp: new Date().toISOString()
      });

    } catch (err) {
      console.error('Restoration failed:', err.message);
      res.status(500).json({ error: 'File restoration failed', details: err.message });
    }
  }
}

module.exports = RestoreController;
