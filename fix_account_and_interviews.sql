-- Fix for Account Creation: Create the missing RPC function
-- This allows Admins to create auth accounts for employees without logging out.
create extension if not exists pgcrypto;

create or replace function admin_create_user_for_profile(
  target_id uuid,
  user_email text,
  user_password text
)
returns void
security definer
set search_path = public
as $$
begin
    -- Check if user already exists
    if exists (select 1 from auth.users where id = target_id) then
        raise exception 'User already exists for this ID';
    end if;

    if exists (select 1 from auth.users where email = user_email) then
        raise exception 'Email already in use by another user';
    end if;

    insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token,
        is_super_admin
    ) values (
        '00000000-0000-0000-0000-000000000000',
        target_id,
        'authenticated',
        'authenticated',
        user_email,
        crypt(user_password, gen_salt('bf')),
        now(),
        '{"provider": "email", "providers": ["email"]}',
        '{}',
        now(),
        now(),
        '',
        '',
        '',
        '',
        false
    );

    insert into auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        created_at,
        updated_at
    ) values (
        gen_random_uuid(),
        target_id,
        format('{"sub": "%s", "email": "%s"}', target_id, user_email)::jsonb,
        'email',
        now(),
        now()
    );
end;
$$ language plpgsql;

create or replace function admin_update_password(
  target_id uuid,
  new_password text
)
returns void
security definer
set search_path = public
as $$
begin
  update auth.users
  set encrypted_password = crypt(new_password, gen_salt('bf')),
      updated_at = now()
  where id = target_id;
end;
$$ language plpgsql;

create or replace function admin_delete_password(
  target_id uuid
)
returns void
security definer
set search_path = public
as $$
begin
  update auth.users
  set encrypted_password = '$2a$06$INVALIDPASSWORDHASHINVALIDPASSWORDHASH',
      updated_at = now()
  where id = target_id;
end;
$$ language plpgsql;


-- Fix for Interviews: Ensure ID is generated automatically
-- If the table lacks the default, this adds it.
ALTER TABLE interviews ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- Force RLS policy update to be sure
DROP POLICY IF EXISTS "Allow authenticated full access interviews" ON interviews;
CREATE POLICY "Allow authenticated full access interviews" ON interviews
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

SELECT 'All fixes applied successfully' as result;
