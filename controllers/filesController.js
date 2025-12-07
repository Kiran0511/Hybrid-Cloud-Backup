const { listFileMetadata } = require('../utils/supabaseUtil');
const { fileExistsInNextcloud } = require('../utils/nextcloudUtil');

class FilesController {
  // List all uploaded files from Supabase
  static async listFiles(req, res) {
    try {
      // Get files from Supabase
      const files = await listFileMetadata();
      
      // Check Nextcloud existence for each file
      const fileList = await Promise.all(files.map(async (file) => {
        let nextcloudExists = false;
        try {
          nextcloudExists = await fileExistsInNextcloud(file.original_filename);
        } catch (error) {
          console.warn(`Failed to check Nextcloud existence for ${file.original_filename}:`, error.message);
          nextcloudExists = false;
        }

        return {
          filename: file.display_name || file.original_filename, // Show user-friendly name
          storedFilename: file.original_filename, // Internal timestamped name
          timestamp: file.upload_timestamp,
          downloadUrl: `/download/${file.original_filename}`, // Use stored filename for download
          fileSize: file.file_size,
          s3BackupStatus: file.s3_backup_status,
          nextcloudExists: nextcloudExists
        };
      }));      res.json({ 
        files: fileList,
        count: fileList.length,
        source: 'supabase'
      });
    } catch (err) {
      console.error('Failed to list files from Supabase:', err.message);
      res.status(500).json({ error: 'Failed to list files from Supabase' });
    }
  }
}

module.exports = FilesController;
