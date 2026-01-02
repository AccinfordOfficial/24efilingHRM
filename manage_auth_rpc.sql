-- Enable pgcrypto for password hashing, ensuring it's in the extensions schema
create schema if not exists extensions;
create extension if not exists pgcrypto schema extensions;

-- Function to create an auth user linked to an existing profile ID
create or replace function admin_create_user_for_profile(
  target_id uuid,
  user_email text,
  user_password text
)
returns void
security definer
set search_path = public, extensions
as $$
begin
    -- Check if user already exists
    if exists (select 1 from auth.users where id = target_id) then
        raise exception 'User already exists for this ID';
    end if;

    if exists (select 1 from auth.users where email = user_email) then
        raise exception 'Email already in use by another user';
    end if;

    -- Insert into auth.users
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
        now(), -- Auto-confirm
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

    -- Insert into auth.identities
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

-- Function to update another user's password
create or replace function admin_update_password(
  target_id uuid,
  new_password text
)
returns void
security definer
set search_path = public, extensions
as $$
begin
  update auth.users
  set encrypted_password = crypt(new_password, gen_salt('bf')),
      updated_at = now()
  where id = target_id;
end;
$$ language plpgsql;

-- Function to 'delete' password (disable login)
create or replace function admin_delete_password(
  target_id uuid
)
returns void
security definer
set search_path = public, extensions
as $$
begin
  -- Set password to an impossible hash
  update auth.users
  set encrypted_password = '$2a$06$INVALIDPASSWORDHASHINVALIDPASSWORDHASH',
      updated_at = now()
  where id = target_id;
end;
$$ language plpgsql;
