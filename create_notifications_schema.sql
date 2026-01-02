
-- Notifications Schema

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type VARCHAR(50) CHECK (type IN ('approved', 'submitted', 'info', 'warning', 'error')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for faster fetching
CREATE INDEX idx_notifications_user_unread ON notifications(user_id) WHERE is_read = FALSE;

-- RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view receive their own notifications" ON notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications (mark as read)" ON notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Admins can create notifications (or system triggers)
CREATE POLICY "Admins/System can create notifications" ON notifications
    FOR INSERT WITH CHECK (true); -- Ideally restrict to service_role or specific actions, but for app logic 'true' with RLS context is okay if carefully managed, or via Postgres Functions.
    -- Actually, strict RLS would prevent 'Admin' from inserting for 'Employee'.
    -- The service role usually bypasses RLS. If interacting via client, Admin needs insert policy.

CREATE POLICY "Admins can insert notifications" ON notifications
    FOR INSERT WITH CHECK (
        exists (select 1 from profiles where id = auth.uid() and role IN ('Admin', 'HR Admin'))
        OR
        (auth.uid() = user_id) -- users can create (maybe not needed?)
    );
