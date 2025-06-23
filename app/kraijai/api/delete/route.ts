import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { deleteBillSessionsForBillId } from '@/app/service/bill.service';

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return Response.json({ error: 'No ID provided' }, { status: 400 });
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