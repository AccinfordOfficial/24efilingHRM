-- Allow Admins to DELETE profiles
-- This is necessary for the 'Delete Employee' feature.
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;

CREATE POLICY "Admins can delete profiles"
ON profiles FOR DELETE
USING (
  (SELECT role FROM profiles WHERE id = auth.uid()) IN ('Admin', 'HR Admin')
);

SELECT 'Added DELETE policy for Admins' as status;
