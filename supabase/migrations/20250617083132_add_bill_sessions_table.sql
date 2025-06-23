-- Create bill_sessions table
CREATE TABLE IF NOT EXISTS public.bill_sessions (
  id uuid not null default gen_random_uuid(),
  user_id uuid null,
  bill_id text not null,
  created_at timestamp with time zone null default timezone('utc'::text, now()),
  updated_at timestamp with time zone null default timezone('utc'::text, now()),
  is_active boolean null default false,
  constraint bill_sessions_pkey primary key (id),
  constraint bill_sessions_user_id_fkey foreign key (user_id) references users (id)
);

-- Create index for is_active
CREATE INDEX IF NOT EXISTS idx_bill_sessions_is_active ON public.bill_sessions USING btree (is_active);

-- Create trigger for updated_at
CREATE TRIGGER set_bill_sessions_updated_at BEFORE
UPDATE ON bill_sessions FOR EACH ROW
EXECUTE FUNCTION handle_updated_at();

-- Add RLS (Row Level Security) policies for bill_sessions table
ALTER TABLE public.bill_sessions ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to read their own bill sessions
CREATE POLICY "Users can view their own bill sessions" ON public.bill_sessions
    FOR SELECT
    USING (auth.uid() = user_id);

-- Create policy to allow users to insert their own bill sessions
CREATE POLICY "Users can insert their own bill sessions" ON public.bill_sessions
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to update their own bill sessions
CREATE POLICY "Users can update their own bill sessions" ON public.bill_sessions
    FOR UPDATE
    USING (auth.uid() = user_id);

-- Create policy to allow users to delete their own bill sessions
CREATE POLICY "Users can delete their own bill sessions" ON public.bill_sessions
    FOR DELETE
    USING (auth.uid() = user_id); 