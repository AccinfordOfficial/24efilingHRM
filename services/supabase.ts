import { createClient } from '@supabase/supabase-js'

// Connect to the real Supabase backend using the provided credentials.
export const supabaseUrl = 'https://qbmjgmmquukfyghuahkz.supabase.co';
export const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFibWpnbW1xdXVrZnlnaHVhaGt6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMxMzUyNzIsImV4cCI6MjA3ODcxMTI3Mn0._zUfZ-mNrkW8HV0Opef0p-SY_11ggRygOLax70gUghA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});