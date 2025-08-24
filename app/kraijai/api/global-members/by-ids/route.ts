import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';

async function getUserIdFromLineId(lineUserId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .eq('line_user_id', lineUserId)
    .single();

  if (error || !data) {
    return null;
  }

  return data.id;
}

// GET - Fetch global members by IDs for the authenticated user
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

    // Get IDs from query parameters
    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get('ids');
    
    if (!idsParam) {
      return NextResponse.json({ error: 'IDs parameter is required' }, { status: 400 });
    }

    const ids = idsParam.split(',').filter(id => id.trim());

    if (ids.length === 0) {
      return NextResponse.json({ error: 'At least one valid ID is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('global_members')
      .select('*')
      .eq('user_id', userId)
      .in('id', ids)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching global members by IDs:', error);
      return NextResponse.json({ error: 'Failed to fetch global members' }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (error) {
    console.error('Error in global members by IDs GET API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 