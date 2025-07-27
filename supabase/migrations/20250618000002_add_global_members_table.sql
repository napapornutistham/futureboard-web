-- Create global_members table
CREATE TABLE IF NOT EXISTS public.global_members (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid not null,
  name text not null,
  promptpay text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint global_members_user_id_fkey foreign key (user_id) references users(id) ON DELETE CASCADE
);

-- Create index for user_id
CREATE INDEX IF NOT EXISTS idx_global_members_user_id ON public.global_members USING btree (user_id);

-- Create trigger for updated_at
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_global_members_updated_at') THEN
    CREATE TRIGGER set_global_members_updated_at
      BEFORE UPDATE ON public.global_members
      FOR EACH ROW
      EXECUTE FUNCTION handle_updated_at();
  END IF;
END $$;

-- Add RLS (Row Level Security) policies for global_members table
ALTER TABLE public.global_members ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations since we use LINE auth
-- The application handles user authorization at the API level
CREATE POLICY "Allow all operations on global_members" ON public.global_members
    FOR ALL
    USING (true)
    WITH CHECK (true); 