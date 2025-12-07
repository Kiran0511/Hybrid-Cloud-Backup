-- Create the file_metadata table in Supabase
-- Run this SQL in your Supabase SQL Editor

CREATE TABLE file_metadata (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  original_filename VARCHAR(255) NOT NULL UNIQUE,
  encrypted_key TEXT NOT NULL,
  encrypted_data TEXT NOT NULL,
  iv VARCHAR(255) NOT NULL,
  file_size BIGINT,
  upload_timestamp TIMESTAMPTZ DEFAULT NOW(),
  storage_location VARCHAR(100) DEFAULT 'private_storage',
  s3_backup_status VARCHAR(20) DEFAULT 'pending' CHECK (s3_backup_status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create an index on original_filename for faster queries
CREATE INDEX idx_file_metadata_filename ON file_metadata(original_filename);

-- Create an index on upload_timestamp for sorting
CREATE INDEX idx_file_metadata_timestamp ON file_metadata(upload_timestamp DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE file_metadata ENABLE ROW LEVEL SECURITY;

-- Create a policy that allows all operations (adjust as needed for your security requirements)
CREATE POLICY "Enable all operations for authenticated users" ON file_metadata
    FOR ALL USING (auth.role() = 'authenticated');

-- Or create more restrictive policies:
-- CREATE POLICY "Enable read access for all users" ON file_metadata FOR SELECT USING (true);
-- CREATE POLICY "Enable insert for authenticated users only" ON file_metadata FOR INSERT WITH CHECK (auth.role() = 'authenticated');
-- CREATE POLICY "Enable update for authenticated users only" ON file_metadata FOR UPDATE USING (auth.role() = 'authenticated');
-- CREATE POLICY "Enable delete for authenticated users only" ON file_metadata FOR DELETE USING (auth.role() = 'authenticated');

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create a trigger to automatically update updated_at
CREATE TRIGGER update_file_metadata_updated_at 
    BEFORE UPDATE ON file_metadata 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
