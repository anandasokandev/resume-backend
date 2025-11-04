-- Add job-specific fields to projects table
ALTER TABLE projects
  ADD COLUMN job_position VARCHAR(255) NULL AFTER title,
  ADD COLUMN company VARCHAR(255) NULL AFTER job_position,
  ADD COLUMN job_description TEXT NULL AFTER company;

-- Helpful index (optional) for user + status queries remains unchanged

