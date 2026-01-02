
-- Fix Attendance Status Constraint to allow 'WORKING', 'ON_BREAK', 'COMPLETED'
-- The application logic tracks real-time status which was missing from the schema.

ALTER TABLE attendance_logs DROP CONSTRAINT IF EXISTS attendance_logs_status_check;

ALTER TABLE attendance_logs 
ADD CONSTRAINT attendance_logs_status_check 
CHECK (status IN (
    'PENDING', 
    'PRESENT', 
    'ABSENT', 
    'LATE', 
    'EARLY_EXIT', 
    'ON_LEAVE', 
    'WORKING', 
    'ON_BREAK', 
    'COMPLETED'
));

SELECT 'Attendance status constraint updated successfully' as result;
