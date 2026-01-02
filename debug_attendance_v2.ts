
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load env
dotenv.config({ path: path.resolve(__dirname, '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Env vars");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkLogs() {
    console.log("--- DEBUG START ---");

    // 1. Get user by email to ensure we have the ID
    const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, first_name')
        .ilike('email', '%rebels%');

    if (profileError) {
        console.error("Profile Error:", profileError);
        return;
    }

    console.log("Found Profiles:", profiles);

    if (!profiles || profiles.length === 0) {
        console.log("No profile found for rebels@gmail.com");
        return;
    }

    const employeeId = profiles[0].id;

    // 2. Fetch Attendance Logs for this user
    const { data: logs, error: logsError } = await supabase
        .from('attendance_logs')
        .select('*')
        .eq('employee_id', employeeId)
        .order('created_at', { ascending: false });

    if (logsError) {
        console.error("Logs Error:", logsError);
    } else {
        console.log(`Found ${logs.length} attendance logs for user:`);
        logs.forEach(log => {
            console.log(`[Log ID: ${log.id}] Date: ${log.date} | ClockIn: ${log.clock_in} | CheckOut: ${log.clock_out} | CreatedAt: ${log.created_at}`);
        });
    }

    console.log("--- DEBUG END ---");
}

checkLogs();
