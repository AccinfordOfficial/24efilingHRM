
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load env
dotenv.config({ path: path.resolve(__dirname, '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    fs.writeFileSync('debug_output.txt', "Missing Env vars");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkLogs() {
    let output = "--- DEBUG START ---\n";

    // 1. Get user by email
    const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, first_name')
        .ilike('email', '%rebels%');

    if (profileError) {
        output += `Profile Error: ${JSON.stringify(profileError)}\n`;
    } else if (!profiles || profiles.length === 0) {
        output += "No profile found for rebels@gmail.com\n";
    } else {
        const employeeId = profiles[0].id;
        output += `Found Profile: ${profiles[0].email} (${employeeId})\n`;

        // 2. Fetch Attendance Logs for this user
        const { data: logs, error: logsError } = await supabase
            .from('attendance_logs')
            .select('*')
            .eq('employee_id', employeeId)
            .order('created_at', { ascending: false });

        if (logsError) {
            output += `Logs Error: ${JSON.stringify(logsError)}\n`;
        } else {
            output += `Found ${logs.length} attendance logs for user:\n`;
            logs.forEach(log => {
                output += `[${log.date}] ClockIn: ${log.clock_in} | Status: ${log.status} | Created: ${log.created_at}\n`;
            });
        }
    }

    output += "--- DEBUG END ---";
    fs.writeFileSync('debug_output.txt', output);
}

checkLogs();
