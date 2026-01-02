
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path, { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import fs from 'fs';

const envConfig = dotenv.parse(fs.readFileSync(path.resolve(__dirname, '.env.local')));
const supabase = createClient(envConfig.VITE_SUPABASE_URL, envConfig.VITE_SUPABASE_ANON_KEY);

async function diagnoseVisibility() {
    console.log("--- DIAGNOSTIC START ---");

    // 1. Check Profiles and Roles
    console.log("\n1. CHECKING PROFILES & ROLES:");
    const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, role, first_name');

    if (profileError) console.error(profileError);
    else {
        profiles.forEach(p => {
            console.log(`- ${p.email} | Role: "${p.role}" | ID: ${p.id}`);
        });
    }

    // 2. Check Attendance Logs Dates
    console.log("\n2. CHECKING ATTENDANCE LOGS:");
    const { data: logs, error: logsError } = await supabase
        .from('attendance_logs')
        .select('id, date, status, employee_id, created_at');

    if (logsError) console.error(logsError);
    else {
        console.log(`Found ${logs.length} logs total (visible to ANON KEY - which mimics authenticated user typically).`);
        logs.forEach(l => {
            console.log(`- Log[${l.id}] Date: "${l.date}" | Status: ${l.status} | Emp: ${l.employee_id}`);
        });
    }

    // 3. Check Timesheet Entries
    console.log("\n3. CHECKING TIMESHEETS:");
    const { data: sheets, error: sheetError } = await supabase
        .from('timesheet_entries')
        .select('id, date, status, employee_id');

    if (sheetError) console.error(sheetError);
    else {
        sheets.forEach(s => {
            console.log(`- Sheet[${s.id}] Date: "${s.date}" | Status: ${s.status} | Emp: ${s.employee_id}`);
        });
    }

    console.log("--- DIAGNOSTIC END ---");
}

diagnoseVisibility();
