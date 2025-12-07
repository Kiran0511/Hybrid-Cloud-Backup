-- Migration to add display_name column for storing original user filenames
-- Run this in your Supabase SQL editor

-- Add display_name column to store the original filename that users see
ALTER TABLE file_metadata 
ADD COLUMN display_name TEXT;

-- Update existing records to use original_filename as display_name
UPDATE file_metadata 
SET display_name = original_filename 
WHERE display_name IS NULL;

-- Add a comment to explain the columns
COMMENT ON COLUMN file_metadata.original_filename IS 'Unique timestamped filename used for storage';
COMMENT ON COLUMN file_metadata.display_name IS 'Original filename as uploaded by user';
