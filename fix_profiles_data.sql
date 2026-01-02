-- Force Sync Profiles and ensure Admin access
-- Run this in Supabase SQL Editor

DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN SELECT * FROM auth.users LOOP
        -- Attempt to insert or update profile for every user
        INSERT INTO public.profiles (id, email, first_name, last_name, role, status)
        VALUES (
            user_record.id,
            user_record.email,
            COALESCE(user_record.raw_user_meta_data->>'first_name', 'Admin'),
            COALESCE(user_record.raw_user_meta_data->>'last_name', 'User'),
            'Admin', -- FORCE ADMIN ROLE for debugging/access
            'ACTIVE'
        )
        ON CONFLICT (id) DO UPDATE
        SET 
            role = 'Admin', -- Ensure they are Admin
            status = 'ACTIVE',
            email = EXCLUDED.email; -- Sync email
            
        RAISE NOTICE 'Synced profile for %', user_record.email;
    END LOOP;
END $$;
