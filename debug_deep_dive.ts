
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env') });

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);

async function debugAttendance() {
    console.log("--- DEBUG DEEP DIVE ---");

    // 1. Find User
    const { data: users, error: userError } = await supabase
        .from('profiles')
        .select('id, email')
        .ilike('email', '%rebels%');

    if (userError || !users?.length) {
        console.log("User not found:", userError || "No results");
        return;
    }

    const userId = users[0].id;
    console.log(`User ID: ${userId} (${users[0].email})`);

    // 2. Fetch ALL logs
    const { data: logs, error: logsError } = await supabase
        .from('attendance_logs')
        .select('*')
        .eq('employee_id', userId)
        .order('date', { ascending: false });

    if (logsError) {
        console.error("Logs Error:", logsError);
        return;
    }

    console.log("\n--- ATTENDANCE RECORDS IN DB ---");
    logs.forEach(log => {
        console.log(`Date (DB Column): "${log.date}"`);
        console.log(`Clock In (ISO):   ${log.clock_in}`);
        console.log(`Clock Out (ISO):  ${log.clock_out}`);
        console.log(`Status:           ${log.status}`);
        console.log("------------------------------------------------");
    });
}

debugAttendance();
