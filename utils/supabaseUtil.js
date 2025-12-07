const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Create file metadata record
async function createFileMetadata(metadata) {
  try {
    const { data, error } = await supabase
      .from('file_metadata')
      .insert([
        {
          original_filename: metadata.originalFileName, // This will now be the unique timestamped name
          display_name: metadata.originalName || metadata.originalFileName, // Store the original user filename
          encrypted_key: metadata.encryptedKey,
          encrypted_data: metadata.encryptedData,
          iv: metadata.iv,
          file_size: metadata.fileSize || null,
          upload_timestamp: metadata.timestamp,
          storage_location: 'nextcloud',
          s3_backup_status: metadata.s3BackupStatus || 'pending'
        }
      ])
      .select();

    if (error) {
      console.error('Supabase insert error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      throw new Error(`Supabase insert failed: ${error.message}`);
    }

    return data[0];
  } catch (err) {
    console.error('createFileMetadata error:', err);
    throw err;
  }
}

// Get file metadata by filename
async function getFileMetadata(filename) {
  const { data, error } = await supabase
    .from('file_metadata')
    .select('*')
    .eq('original_filename', filename)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No rows found
      return null;
    }
    console.error('Supabase select error:', error);
    throw error;
  }

  return data;
}

// List all file metadata
async function listFileMetadata() {
  const { data, error } = await supabase
    .from('file_metadata')
    .select('*')
    .order('upload_timestamp', { ascending: false });

  if (error) {
    console.error('Supabase list error:', error);
    throw error;
  }

  return data;
}

// Update S3 backup status
async function updateS3BackupStatus(filename, status) {
  try {
    const { data, error } = await supabase
      .from('file_metadata')
      .update({ s3_backup_status: status })
      .eq('original_filename', filename)
      .select();

    if (error) {
      console.error('Supabase update error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      throw new Error(`Supabase update failed: ${error.message}`);
    }

    return data[0];
  } catch (err) {
    console.error('updateS3BackupStatus error:', err);
    throw err;
  }
}

// Update existing file metadata (for handling duplicate uploads)
async function updateFileMetadata(filename, metadata) {
  try {
    const { data, error } = await supabase
      .from('file_metadata')
      .update({
        encrypted_key: metadata.encryptedKey,
        encrypted_data: metadata.encryptedData,
        iv: metadata.iv,
        file_size: metadata.fileSize,
        upload_timestamp: metadata.timestamp,
        s3_backup_status: metadata.s3BackupStatus
      })
      .eq('original_filename', filename)
      .select();

    if (error) {
      console.error('Supabase update metadata error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      throw new Error(`Supabase metadata update failed: ${error.message}`);
    }

    return data[0];
  } catch (err) {
    console.error('updateFileMetadata error:', err);
    throw err;
  }
}

// Delete file metadata
async function deleteFileMetadata(filename) {
  const { data, error } = await supabase
    .from('file_metadata')
    .delete()
    .eq('original_filename', filename)
    .select();

  if (error) {
    console.error('Supabase delete error:', error);
    throw error;
  }

  return data[0];
}

// Test Supabase connection
async function testSupabaseConnection() {
  try {
    const { data, error } = await supabase
      .from('file_metadata')
      .select('count', { count: 'exact', head: true });

    if (error) {
      console.error('Supabase connection test failed:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      return false;
    }

    console.log('✅ Supabase connection successful');
    return true;
  } catch (err) {
    console.error('Supabase connection error:', err);
    return false;
  }
}

module.exports = {
  createFileMetadata,
  getFileMetadata,
  listFileMetadata,
  updateS3BackupStatus,
  updateFileMetadata,
  deleteFileMetadata,
  testSupabaseConnection,
  supabase
};
