const axios = require('axios');

class HealthController {
  // Check system health and S3 connectivity
  static async checkHealth(req, res) {
    try {
      const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          confidentialModule: false,
          s3Connection: false,
          supabaseConnection: false,
          nextcloudConnection: false
        },
        storage: {
          nextcloudFiles: 0,
          metadataFiles: 0
        }
      };

      // Check confidential module
      try {
        await axios.get('http://localhost:5001/health', { timeout: 5000 });
        health.services.confidentialModule = true;
      } catch {
        health.services.confidentialModule = false;
      }

      // Check S3 connectivity
      try {
        const { S3Client, HeadBucketCommand } = require('@aws-sdk/client-s3');
        const s3 = new S3Client({
          region: process.env.AWS_REGION,
          credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
          }
        });
        
        await s3.send(new HeadBucketCommand({ Bucket: process.env.S3_BUCKET_NAME }));
        health.services.s3Connection = true;
      } catch {
        health.services.s3Connection = false;
      }

      // Check Supabase connectivity
      try {
        const { testSupabaseConnection } = require('../utils/supabaseUtil');
        health.services.supabaseConnection = await testSupabaseConnection();
      } catch {
        health.services.supabaseConnection = false;
      }

      // Check Nextcloud connectivity
      try {
        const { testNextcloudConnection } = require('../utils/nextcloudUtil');
        health.services.nextcloudConnection = await testNextcloudConnection();
      } catch {
        health.services.nextcloudConnection = false;
      }

      // Get file count from Supabase instead of local storage
      try {
        const { listFileMetadata } = require('../utils/supabaseUtil');
        const files = await listFileMetadata();
        health.storage.nextcloudFiles = files.length;
        health.storage.metadataFiles = files.length; // Same count since each file has metadata
      } catch {
        health.storage.nextcloudFiles = 0;
        health.storage.metadataFiles = 0;
      }

      // Determine overall status
      if (!health.services.confidentialModule || !health.services.s3Connection || !health.services.nextcloudConnection) {
        health.status = 'degraded';
      }

      res.json(health);
    } catch (err) {
      res.status(500).json({ 
        status: 'error', 
        message: 'Health check failed',
        error: err.message 
      });
    }
  }
}

module.exports = HealthController;
