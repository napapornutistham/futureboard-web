-- Drop existing RLS policies for group_bills
DROP POLICY IF EXISTS "Users can view their own group bills" ON public.group_bills;
DROP POLICY IF EXISTS "Users can insert their own group bills" ON public.group_bills;
DROP POLICY IF EXISTS "Users can update their own group bills" ON public.group_bills;
DROP POLICY IF EXISTS "Users can delete their own group bills" ON public.group_bills;

-- Drop existing RLS policies for shared_bills
DROP POLICY IF EXISTS "Users can view bills in their group bills" ON public.shared_bills;
DROP POLICY IF EXISTS "Users can insert bills into their group bills" ON public.shared_bills;
DROP POLICY IF EXISTS "Users can update bills in their group bills" ON public.shared_bills;

-- Create new RLS policies for group_bills (allowing all operations since we use LINE auth)
CREATE POLICY "Allow all operations on group_bills" ON public.group_bills
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Create new RLS policies for shared_bills (allowing all operations since we use LINE auth)
CREATE POLICY "Allow all operations on shared_bills with group" ON public.shared_bills
    FOR ALL
    USING (true)
    WITH CHECK (true); 

-- Add members table for group bills
CREATE TABLE IF NOT EXISTS public.group_bill_members (
  id uuid not null default gen_random_uuid(),
  group_bill_id uuid not null,
  name text not null,
  promptpay text,
  created_at timestamp with time zone null default timezone('utc'::text, now()),
  updated_at timestamp with time zone null default timezone('utc'::text, now()),
  constraint group_bill_members_pkey primary key (id),
  constraint group_bill_members_group_bill_id_fkey foreign key (group_bill_id) references group_bills(id) ON DELETE CASCADE
);

-- Create index for group_bill_id
CREATE INDEX IF NOT EXISTS idx_group_bill_members_group_bill_id ON public.group_bill_members USING btree (group_bill_id);

-- Create trigger for updated_at
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'set_group_bill_members_updated_at'
    ) THEN
        CREATE TRIGGER set_group_bill_members_updated_at BEFORE
        UPDATE ON group_bill_members FOR EACH ROW
        EXECUTE FUNCTION handle_updated_at();
    END IF;
END $$;

-- Enable RLS
ALTER TABLE public.group_bill_members ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Allow all operations on group_bill_members" ON public.group_bill_members
    FOR ALL
    USING (true)
    WITH CHECK (true); 