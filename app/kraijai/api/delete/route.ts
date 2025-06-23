import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { deleteBillSessionsForBillId } from '@/app/service/bill.service';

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

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return Response.json({ error: 'No ID provided' }, { status: 400 });
    }

    // Get the user ID from the Authorization header (LINE user ID)
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const lineUserId = authHeader.substring(7); // Remove 'Bearer ' prefix
    const userId = await getUserIdFromLineId(lineUserId);
    
    if (!userId) {
      return Response.json({ error: 'User not found' }, { status: 401 });
    }

    // Check if the user has a session for this bill (ownership validation)
    const { data: sessionData, error: sessionError } = await supabase
      .from('bill_sessions')
      .select('id')
      .eq('user_id', userId)
      .eq('bill_id', id)
      .maybeSingle();

    if (sessionError) {
      console.error('Error checking bill ownership:', sessionError);
      return Response.json({ error: 'Failed to verify bill ownership' }, { status: 500 });
    }

    // If user doesn't have a session for this bill, they can't delete it
    if (!sessionData) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    // Delete bill sessions for this bill ID first
    await deleteBillSessionsForBillId(id);

    // Delete the bill from shared_bills table
    const { error } = await supabase
      .from('shared_bills')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting bill:', error);
      return Response.json({ error: 'Failed to delete bill' }, { status: 500 });
    }

    return Response.json({ message: 'Bill deleted successfully' });
  } catch (error: unknown) {
    console.error('Error deleting bill:', error);
    return NextResponse.json({ message: 'Error deleting bill' }, { status: 500 });
  }
} 