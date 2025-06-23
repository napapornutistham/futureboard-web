-- Add unique constraint to prevent duplicate bill sessions
-- This ensures that a user can only have one active session per bill
ALTER TABLE public.bill_sessions 
ADD CONSTRAINT bill_sessions_user_bill_unique 
UNIQUE (user_id, bill_id);

-- Create index for better performance on user_id and bill_id lookups
CREATE INDEX IF NOT EXISTS idx_bill_sessions_user_bill ON public.bill_sessions (user_id, bill_id); 