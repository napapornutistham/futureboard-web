import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';

// Helper function to get user ID from LINE user ID
async function getUserIdFromLineId(lineUserId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .eq('line_user_id', lineUserId)
    .maybeSingle();
  
  if (error) {
    console.error('Error getting user ID:', error);
    return null;
  }
  
  return data?.id || null;
}

// GET - Fetch all global members for the authenticated user
export async function GET(request: Request) {
  try {
    // Get the user ID from the Authorization header (LINE user ID)
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const lineUserId = authHeader.substring(7); // Remove 'Bearer ' prefix
    const userId = await getUserIdFromLineId(lineUserId);
    
    if (!userId) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('global_members')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching global members:', error);
      return NextResponse.json({ error: 'Failed to fetch global members' }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (error) {
    console.error('Error in global members GET API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - Create a new global member
export async function POST(request: Request) {
  try {
    // Get the user ID from the Authorization header (LINE user ID)
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const lineUserId = authHeader.substring(7); // Remove 'Bearer ' prefix
    const userId = await getUserIdFromLineId(lineUserId);
    
    if (!userId) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    const { name, promptpay } = await request.json();

    // Validate required fields
    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    // Check for duplicate names for this user
    const { data: existingMember, error: checkError } = await supabase
      .from('global_members')
      .select('id')
      .eq('user_id', userId)
      .eq('name', name.trim())
      .maybeSingle();

    if (checkError) {
      console.error('Error checking for duplicate member:', checkError);
      return NextResponse.json({ error: 'Failed to check for duplicate member' }, { status: 500 });
    }

    if (existingMember) {
      return NextResponse.json({ error: 'A member with this name already exists' }, { status: 409 });
    }

    const { data, error } = await supabase
      .from('global_members')
      .insert({
        user_id: userId,
        name: name.trim(),
        promptpay: promptpay?.trim() || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating global member:', error);
      return NextResponse.json({ error: 'Failed to create global member' }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in global members POST API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT - Update an existing global member
export async function PUT(request: Request) {
  try {
    // Get the user ID from the Authorization header (LINE user ID)
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const lineUserId = authHeader.substring(7); // Remove 'Bearer ' prefix
    const userId = await getUserIdFromLineId(lineUserId);
    
    if (!userId) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    const { id, name, promptpay } = await request.json();

    // Validate required fields
    if (!id) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 });
    }

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    // Check if the member exists and belongs to the user
    const { data: existingMember, error: checkError } = await supabase
      .from('global_members')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();

    if (checkError) {
      console.error('Error checking member ownership:', checkError);
      return NextResponse.json({ error: 'Failed to verify member ownership' }, { status: 500 });
    }

    if (!existingMember) {
      return NextResponse.json({ error: 'Member not found or access denied' }, { status: 404 });
    }

    // Check for duplicate names (excluding current member)
    const { data: duplicateMember, error: duplicateError } = await supabase
      .from('global_members')
      .select('id')
      .eq('user_id', userId)
      .eq('name', name.trim())
      .neq('id', id)
      .maybeSingle();

    if (duplicateError) {
      console.error('Error checking for duplicate member:', duplicateError);
      return NextResponse.json({ error: 'Failed to check for duplicate member' }, { status: 500 });
    }

    if (duplicateMember) {
      return NextResponse.json({ error: 'A member with this name already exists' }, { status: 409 });
    }

    const { data, error } = await supabase
      .from('global_members')
      .update({
        name: name.trim(),
        promptpay: promptpay?.trim() || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating global member:', error);
      return NextResponse.json({ error: 'Failed to update global member' }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in global members PUT API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Delete a global member
export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 });
    }

    // Get the user ID from the Authorization header (LINE user ID)
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const lineUserId = authHeader.substring(7); // Remove 'Bearer ' prefix
    const userId = await getUserIdFromLineId(lineUserId);
    
    if (!userId) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    // Check if the member exists and belongs to the user
    const { data: existingMember, error: checkError } = await supabase
      .from('global_members')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();

    if (checkError) {
      console.error('Error checking member ownership:', checkError);
      return NextResponse.json({ error: 'Failed to verify member ownership' }, { status: 500 });
    }

    if (!existingMember) {
      return NextResponse.json({ error: 'Member not found or access denied' }, { status: 404 });
    }

    const { error } = await supabase
      .from('global_members')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting global member:', error);
      return NextResponse.json({ error: 'Failed to delete global member' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Global member deleted successfully' });
  } catch (error) {
    console.error('Error in global members DELETE API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 