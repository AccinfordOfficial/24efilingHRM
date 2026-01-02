-- Comprehensive Fix for Authentication and Employee Login

-- 1. Ensure required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Create RPC to Create User for Existing Profile
-- This allows Admins to "activate" a login for an existing Employee profile.
-- It forces the new Auth User ID to match the existing Profile ID.

CREATE OR REPLACE FUNCTION admin_create_user_for_profile(
    target_id UUID,
    user_email TEXT,
    user_password TEXT
) RETURNS JSON AS $$
DECLARE
    v_role TEXT;
    v_first_name TEXT;
    v_last_name TEXT;
BEGIN
    -- Get profile details
    SELECT role, first_name, last_name INTO v_role, v_first_name, v_last_name
    FROM profiles
    WHERE id = target_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Profile with ID % not found', target_id;
    END IF;

    -- Check if user already exists in auth.users
    IF EXISTS (SELECT 1 FROM auth.users WHERE id = target_id) THEN
        RAISE EXCEPTION 'User account already exists for this profile.';
    END IF;

    IF EXISTS (SELECT 1 FROM auth.users WHERE email = user_email) THEN
        RAISE EXCEPTION 'Email % is already registered to another user.', user_email;
    END IF;

    -- Insert into auth.users
    -- We force the ID to match the profile ID
    -- We auto-confirm the email
    INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        recovery_sent_at,
        last_sign_in_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        target_id,
        'authenticated',
        'authenticated',
        user_email,
        crypt(user_password, gen_salt('bf')),
        NOW(), -- Auto confirm
        NULL,
        NULL,
        '{"provider": "email", "providers": ["email"]}',
        jsonb_build_object(
            'role', v_role,
            'first_name', v_first_name,
            'last_name', v_last_name
        ),
        NOW(),
        NOW(),
        '',
        '',
        '',
        ''
    );

    -- Update the profile email to match (just in case)
    UPDATE profiles SET email = user_email WHERE id = target_id;

    RETURN json_build_object('success', true, 'user_id', target_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3. Create RPC to Delete Password (Revoke Access)
CREATE OR REPLACE FUNCTION admin_delete_password(target_id UUID) 
RETURNS JSON AS $$
BEGIN
    -- We don't delete the profile, just the auth user record
    DELETE FROM auth.users WHERE id = target_id;
    RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 4. Create RPC to Update Password
CREATE OR REPLACE FUNCTION admin_update_password(
    target_id UUID,
    new_password TEXT
) RETURNS JSON AS $$
BEGIN
    UPDATE auth.users 
    SET encrypted_password = crypt(new_password, gen_salt('bf'))
    WHERE id = target_id;
    
    RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 5. Helper: Ensure Profiles RLS allows Login Reading
-- Sometimes RLS prevents new users from reading their own profile immediately
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
CREATE POLICY "Users can read own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

-- Ensure Admins can read all profiles
DROP POLICY IF EXISTS "Admins can read all profiles" ON profiles;
CREATE POLICY "Admins can read all profiles" ON profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role IN ('Admin', 'HR Admin')
        )
    );

-- Allow Admins to insert/update profiles
DROP POLICY IF EXISTS "Admins can update profiles" ON profiles;
CREATE POLICY "Admins can update profiles" ON profiles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role IN ('Admin', 'HR Admin')
        )
    );

-- 6. Trigger to sync Role from Profile to Auth (Optional but good)
-- If admin changes role in Profile UI, it should reflect in Auth Metadata
CREATE OR REPLACE FUNCTION sync_role_to_auth() RETURNS TRIGGER AS $$
BEGIN
    IF OLD.role IS DISTINCT FROM NEW.role THEN
        UPDATE auth.users
        SET raw_user_meta_data = jsonb_set(
            COALESCE(raw_user_meta_data, '{}'::jsonb),
            '{role}',
            to_jsonb(NEW.role)
        )
        WHERE id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_profile_role_change ON profiles;
CREATE TRIGGER on_profile_role_change
    AFTER UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION sync_role_to_auth();

