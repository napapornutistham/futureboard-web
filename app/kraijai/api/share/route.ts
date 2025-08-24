// import { createClient } from '@supabase/supabase-js';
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

interface SharePayload {
  orders: {
    name: string;
    value: number;
    selectedPeople: string[];
    payer: string;
  }[];
  people: {
    name: string;
    paid: number;
    owes: number;
    balance: number;
  }[];
  payment_info: {
    accountName: string;
    promptpay: string;
    fullName: string;
    bankName: string;
  };
  totalAmount: number;
  timestamp: string;
  // VAT and Service Charge settings
  vatEnabled?: boolean;
  vatPercent?: number;
  serviceChargeEnabled?: boolean;
  serviceChargePercent?: number;
}

export async function POST(request: Request) {
  try {
    const data = (await request.json()) as SharePayload;
    
    // Insert data into Supabase and get the generated UUID
    const { data: insertedData, error } = await supabase
      .from('shared_bills')
      .insert({
        ...data,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours from now
      })
      .select('id')
      .single();

    if (error) throw error;
    
    return Response.json({ shareId: insertedData.id });
  } catch (error: unknown) {
    console.error('Error sharing bill:', error);
    return NextResponse.json({ message: 'Error sharing bill' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return Response.json({ error: 'No ID provided' }, { status: 400 });
    }

    // Get the user ID from the Authorization header (LINE user ID) if provided
    const authHeader = request.headers.get('authorization');
    let userId = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const lineUserId = authHeader.substring(7); // Remove 'Bearer ' prefix
      userId = await getUserIdFromLineId(lineUserId);
    }

    // If user is authenticated, check if they have access to this bill
    if (userId) {
      const { data: sessionData, error: sessionError } = await supabase
        .from('bill_sessions')
        .select('id')
        .eq('user_id', userId)
        .eq('bill_id', id)
        .maybeSingle();

      if (sessionError) {
        console.error('Error checking bill session:', sessionError);
        // Continue without ownership validation for public access
      } else if (!sessionData) {
        // User is authenticated but doesn't own this bill - still allow public access
        console.log('Authenticated user does not own this bill, allowing public access');
      }
    }

    const { data, error } = await supabase
      .from('shared_bills')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return Response.json({ error: 'Share not found' }, { status: 404 });
    }

    // // Check if the share has expired
    // if (new Date(data.expires_at) < new Date()) {
    //   return Response.json({ error: 'Share has expired' }, { status: 410 });
    // }

    return Response.json(data);
  } catch (error: unknown) {
    console.error('Error fetching shared bill:', error);
    return NextResponse.json({ message: 'Error fetching shared bill' }, { status: 500 });
  }
} 