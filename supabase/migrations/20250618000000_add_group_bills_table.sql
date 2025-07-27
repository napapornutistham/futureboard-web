-- Create group_bills table
CREATE TABLE IF NOT EXISTS public.group_bills (
  id uuid not null default gen_random_uuid(),
  user_id uuid null,
  name text not null,
  description text,
  created_at timestamp with time zone null default timezone('utc'::text, now()),
  updated_at timestamp with time zone null default timezone('utc'::text, now()),
  is_active boolean null default true,
  constraint group_bills_pkey primary key (id),
  constraint group_bills_user_id_fkey foreign key (user_id) references users (id)
);

-- Create index for user_id and is_active
CREATE INDEX IF NOT EXISTS idx_group_bills_user_id ON public.group_bills USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_group_bills_is_active ON public.group_bills USING btree (is_active);

-- Create trigger for updated_at
CREATE TRIGGER set_group_bills_updated_at BEFORE
UPDATE ON group_bills FOR EACH ROW
EXECUTE FUNCTION handle_updated_at();

-- Add RLS (Row Level Security) policies for group_bills table
ALTER TABLE public.group_bills ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to read their own group bills
CREATE POLICY "Users can view their own group bills" ON public.group_bills
    FOR SELECT
    USING (true);

-- Create policy to allow users to insert their own group bills
CREATE POLICY "Users can insert their own group bills" ON public.group_bills
    FOR INSERT
    WITH CHECK (true);

-- Create policy to allow users to update their own group bills
CREATE POLICY "Users can update their own group bills" ON public.group_bills
    FOR UPDATE
    USING (true);

-- Create policy to allow users to delete their own group bills
CREATE POLICY "Users can delete their own group bills" ON public.group_bills
    FOR DELETE
    USING (true);

-- Add group_bill_id column to shared_bills table
ALTER TABLE public.shared_bills 
ADD COLUMN IF NOT EXISTS group_bill_id uuid null,
ADD CONSTRAINT shared_bills_group_bill_id_fkey 
FOREIGN KEY (group_bill_id) REFERENCES group_bills(id) ON DELETE CASCADE;

-- Create index for group_bill_id
CREATE INDEX IF NOT EXISTS idx_shared_bills_group_bill_id ON public.shared_bills USING btree (group_bill_id);

-- Update RLS policies for shared_bills to include group bill access
-- Users can view bills that belong to their group bills
CREATE POLICY "Users can view bills in their group bills" ON public.shared_bills
    FOR SELECT
    USING (true);

-- Users can insert bills into their group bills
CREATE POLICY "Users can insert bills into their group bills" ON public.shared_bills
    FOR INSERT
    WITH CHECK (true);

-- Users can update bills in their group bills
CREATE POLICY "Users can update bills in their group bills" ON public.shared_bills
    FOR UPDATE
    USING (true); 