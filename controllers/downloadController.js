const axios = require('axios');
const { getFileMetadata } = require('../utils/supabaseUtil');
const { downloadFromS3 } = require('../utils/s3Util');
const { downloadFromNextcloud, fileExistsInNextcloud } = require('../utils/nextcloudUtil');

class DownloadController {
  // Download and decrypt a file
  static async downloadFile(req, res) {
    try {
      const filename = req.params.filename;
      
      // Try to get files from Nextcloud
      let encryptedFileBuffer = null;
      let metadataBuffer = null;
      
      try {
        const nextcloudFileExists = await fileExistsInNextcloud(filename);
        const nextcloudMetadataExists = await fileExistsInNextcloud(`${filename}.json`);
        
        if (nextcloudFileExists && nextcloudMetadataExists) {
          console.log(`📥 Downloading "${filename}" from Nextcloud...`);
          
          // Download encrypted file from Nextcloud
          encryptedFileBuffer = await downloadFromNextcloud(filename);
          
          // Download metadata from Nextcloud
          metadataBuffer = await downloadFromNextcloud(`${filename}.json`);
          
          console.log(`✅ File "${filename}" successfully downloaded from Nextcloud`);
        }
      } catch (nextcloudError) {
        console.error('Failed to download from Nextcloud:', nextcloudError.message);
      }
      
      if (!encryptedFileBuffer || !metadataBuffer) {
        console.log(`❌ File "${filename}" not found in Nextcloud storage`);
        
        // Get display name from Supabase for better user experience
        let displayName = filename;
        try {
          const supabaseData = await getFileMetadata(filename);
          if (supabaseData) {
            displayName = supabaseData.display_name || filename;
          }
        } catch (error) {
          console.warn('Could not get display name from Supabase:', error.message);
        }
        
        return res.status(404).json({ 
          error: 'File not available for download',
          message: `File "${displayName}" is not present in Nextcloud storage`,
          suggestion: `Please restore the file first using: POST /restore/${filename}`,
          action_required: 'restore_first',
          filename: filename,
          displayName: displayName
        });
      }
      
      console.log(`✅ File "${filename}" found in Nextcloud, proceeding with download`);
      
      // Try to get metadata from Supabase first for display name
      let encryptionMetadata;
      let displayName = filename; // Default display name
      try {
        const supabaseData = await getFileMetadata(filename);
        if (supabaseData) {
          encryptionMetadata = {
            encryptedKey: supabaseData.encrypted_key,
            encryptedData: supabaseData.encrypted_data,
            iv: supabaseData.iv
          };
          displayName = supabaseData.display_name || filename; // Use user-friendly name
          console.log(`📊 Metadata loaded from Supabase for "${filename}" (display: "${displayName}")`);
        }
      } catch (supabaseError) {
        console.error('Failed to get metadata from Supabase:', supabaseError.message);
      }

      // Fallback to Nextcloud metadata file if Supabase fails
      if (!encryptionMetadata) {
        try {
          encryptionMetadata = JSON.parse(metadataBuffer.toString());
          displayName = encryptionMetadata.originalName || encryptionMetadata.originalFileName || filename;
          console.log(`📁 Metadata loaded from Nextcloud file for "${filename}"`);
        } catch (parseError) {
          console.error('Failed to parse Nextcloud metadata:', parseError.message);
          return res.status(500).json({ 
            error: 'Failed to read file metadata',
            details: 'Nextcloud metadata file is corrupted or unreadable'
          });
        }
      }
      
      // Send decryption request to confidential module
      const response = await axios.post('http://localhost:5001/decrypt', {
        encryptedKey: encryptionMetadata.encryptedKey,
        encryptedData: encryptionMetadata.encryptedData,
        iv: encryptionMetadata.iv
      }, {
        responseType: 'arraybuffer'
      });

      // Send the decrypted file back to client
      res.set({
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${displayName}"`
      });
      res.send(Buffer.from(response.data));
      
    } catch (err) {
      console.error('Download failed:', err.message);
      res.status(500).json({ error: 'Download failed' });
    }
  }
}

module.exports = DownloadController;
