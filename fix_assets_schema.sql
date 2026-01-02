
DO $$ 
BEGIN 
    -- Check if 'description' column exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'description') THEN
        ALTER TABLE assets ADD COLUMN description TEXT;
    END IF;
    
    -- Check if 'purchase_date' column exists (just in case)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'purchase_date') THEN
        ALTER TABLE assets ADD COLUMN purchase_date DATE;
    END IF;

    -- Refresh schema cache happens automatically in Supabase usually, but sometimes reloading the browser helps.
END $$;
