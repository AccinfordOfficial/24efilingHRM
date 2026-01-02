-- Create a function to handle the custom access token hook
-- This function fetches the user's role from the public.profiles table
-- and adds it as a custom claim 'user_role' to the JWT.

CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  claims jsonb;
  user_role_val text; -- Use text to capture the enum value safely
BEGIN
  -- Check if the user_id exists in the event payload
  IF event ? 'user_id' THEN
    -- Fetch the user's role from the public.profiles table
    SELECT role::text INTO user_role_val
    FROM public.profiles
    WHERE id = (event->>'user_id')::uuid;

    -- If a role is found, add it to the claims
    IF user_role_val IS NOT NULL THEN
      claims := event->'claims';

      -- Ensure claims is an object before setting
      IF jsonb_typeof(claims) IS NULL THEN
        claims := '{}'::jsonb;
      END IF;

      -- Inject the role into the claims with key 'user_role'
      claims := jsonb_set(claims, '{user_role}', to_jsonb(user_role_val));
      
      -- Update the event with the modified claims
      event := jsonb_set(event, '{claims}', claims);
    END IF;
  END IF;

  RETURN event;
END;
$$;

-- Grant permissions to the system role used by Supabase Auth
GRANT EXECUTE ON FUNCTION public.custom_access_token_hook TO supabase_auth_admin;

-- Revoke permissions from public/anon/authenticated users for security
REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook FROM authenticated, anon, public;

-- COMMENT:
-- After running this SQL, you must genericallly go to your Supabase Dashboard:
-- Authentication -> Hooks (Beta) -> Custom Access Token and select this function 'custom_access_token_hook'.
-- OR if using local config, update your config.toml.
