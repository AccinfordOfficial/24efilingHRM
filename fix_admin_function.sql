
-- Function to check if user is an admin
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM profiles 
    WHERE id = auth.uid() 
      AND role IN ('Admin', 'HR Admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
