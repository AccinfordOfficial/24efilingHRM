
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config({ path: path.resolve(__dirname, '.env') });

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);

async function checkRoles() {
    // Check what roles exist in the profiles table
    const { data: profiles, error } = await supabase
        .from('profiles')
        .select('role, email')
        .order('role');

    if (error) {
        console.error(error);
        return;
    }

    const uniqueRoles = [...new Set(profiles.map(p => p.role))];
    fs.writeFileSync('roles_debug.txt', `Unique Roles Found: ${JSON.stringify(uniqueRoles)}\n\nProfiles: ${JSON.stringify(profiles, null, 2)}`);
}

checkRoles();
