import { supabase } from '@/lib/supabaseClient';

async function getUserIdFromLineId(lineUserId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .eq('line_user_id', lineUserId)
    .single();
  
  if (error) {
    console.error('Error getting user ID:', error);
    return null;
  }
  return data?.id ?? null;
}

export async function saveBillId(lineUserId: string, billId: string) {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }
  
  console.log('saveBillId', userId, billId);
  
  // First, check if we already have an active session for this user and bill
  const { data: existingSession, error: checkError } = await supabase
    .from('bill_sessions')
    .select('id, is_active')
    .eq('user_id', userId)
    .eq('bill_id', billId)
    .maybeSingle();

  if (checkError) {
    console.error('Error checking existing session:', checkError);
    return null;
  }

  // If we already have an active session for this bill, don't create a duplicate
  if (existingSession && existingSession.is_active) {
    console.log(`Session already exists and is active for user ${userId} and bill ${billId}`);
    return { success: true };
  }

  // If we have an inactive session for this bill, just activate it
  if (existingSession && !existingSession.is_active) {
    console.log(`Activating existing session for user ${userId} and bill ${billId}`);
    
    // Deactivate all other sessions for this user first
    await supabase
      .from('bill_sessions')
      .update({ is_active: false })
      .eq('user_id', userId);
    
    // Activate this session
    const { error: updateError } = await supabase
      .from('bill_sessions')
      .update({ is_active: true })
      .eq('id', existingSession.id);
    
    if (updateError) {
      console.error('Error activating session:', updateError);
      return null;
    }
    
    return { success: true };
  }

  // If no session exists for this bill, create a new one
  console.log(`Creating new session for user ${userId} and bill ${billId}`);
  
  // First, deactivate all existing sessions for this user
  await supabase
    .from('bill_sessions')
    .update({ is_active: false })
    .eq('user_id', userId);
  
  // Create new session
  const { error: insertError } = await supabase
    .from('bill_sessions')
    .insert({
      user_id: userId, 
      bill_id: billId,
      is_active: true 
    });
  
  if (insertError) {
    console.error('Error creating bill session:', insertError);
    return null;
  }
  
  console.log(`Created new session for user ${userId} and bill ${billId}`);
  return { success: true };
}

export async function loadBillId(lineUserId: string) {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }

  console.log('loadBillId', userId);
  const { data, error } = await supabase
    .from('bill_sessions')
    .select('bill_id')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();
  if (error) return null;
  return data?.bill_id ?? null;
}

export async function loadSpecificBillId(lineUserId: string, billId: string) {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }

  // Check if the bill session exists for this user and bill_id
  const { data: existingSessions, error: checkError } = await supabase
    .from('bill_sessions')
    .select('id, is_active')
    .eq('user_id', userId)
    .eq('bill_id', billId);
  
  if (checkError) {
    console.error('Error checking existing sessions:', checkError);
    return null;
  }
  
  if (!existingSessions || existingSessions.length === 0) {
    console.error('Bill session not found for user and bill_id');
    return null;
  }
  
  // If there are multiple sessions, keep only the first one and delete duplicates
  let sessionToUse = existingSessions[0];
  if (existingSessions.length > 1) {
    const duplicateIds = existingSessions.slice(1).map(s => s.id);
    await supabase
      .from('bill_sessions')
      .delete()
      .in('id', duplicateIds);
  }
  
  // Deactivate all other sessions for this user
  await supabase
    .from('bill_sessions')
    .update({ is_active: false })
    .eq('user_id', userId)
    .neq('id', sessionToUse.id);
  
  // Activate this session
  const { error: updateError } = await supabase
    .from('bill_sessions')
    .update({ is_active: true })
    .eq('id', sessionToUse.id);
  
  if (updateError) {
    console.error('Error activating bill session:', updateError);
    return null;
  }
  
  return billId;
}

export async function cleanupDuplicateSessions(lineUserId: string) {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }

  // Get all sessions for this user
  const { data: allSessions, error: fetchError } = await supabase
    .from('bill_sessions')
    .select('id, bill_id, is_active, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  
  if (fetchError) {
    console.error('Error fetching sessions:', fetchError);
    return null;
  }
  
  if (!allSessions || allSessions.length <= 1) {
    return allSessions;
  }
  
  // Group sessions by bill_id
  const sessionsByBillId = new Map<string, any[]>();
  allSessions.forEach(session => {
    if (!sessionsByBillId.has(session.bill_id)) {
      sessionsByBillId.set(session.bill_id, []);
    }
    sessionsByBillId.get(session.bill_id)!.push(session);
  });
  
  // For each bill_id, keep only the first session and delete duplicates
  const sessionsToDelete: string[] = [];
  
  for (const [billId, sessions] of sessionsByBillId) {
    if (sessions.length > 1) {
      // Keep the first session, delete the rest
      const duplicates = sessions.slice(1);
      sessionsToDelete.push(...duplicates.map(s => s.id));
    }
  }
  
  // Delete duplicate sessions
  if (sessionsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('bill_sessions')
      .delete()
      .in('id', sessionsToDelete);
    
    if (deleteError) {
      console.error('Error deleting duplicate sessions:', deleteError);
      return null;
    }
    
    console.log(`Deleted ${sessionsToDelete.length} duplicate sessions`);
  }
  
  return allSessions.filter(s => !sessionsToDelete.includes(s.id));
}

export async function getAllBillSessions(lineUserId: string) {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }

  const { data, error } = await supabase
    .from('bill_sessions')
    .select('bill_id, is_active, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error getting bill sessions:', error);
    return null;
  }
  
  return data;
}

export async function deleteBillId(lineUserId: string) {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }

  // Deactivate all sessions for this user instead of deleting
  return supabase
    .from('bill_sessions')
    .update({ is_active: false })
    .eq('user_id', userId);
}

export async function deleteBillSessionsForBillId(billId: string) {
  // Delete all bill sessions for this specific bill ID
  const { error } = await supabase
    .from('bill_sessions')
    .delete()
    .eq('bill_id', billId);
  
  if (error) {
    console.error('Error deleting bill sessions:', error);
    return false;
  }
  
  return true;
}

export async function cleanupDuplicateSessionsForUser(lineUserId: string) {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return false;
  }

  // Get all sessions for this user
  const { data: allSessions, error: fetchError } = await supabase
    .from('bill_sessions')
    .select('id, bill_id, is_active, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  
  if (fetchError) {
    console.error('Error fetching sessions:', fetchError);
    return false;
  }
  
  if (!allSessions || allSessions.length <= 1) {
    return true; // No duplicates to clean
  }
  
  // Group sessions by bill_id
  const sessionsByBillId = new Map<string, any[]>();
  allSessions.forEach(session => {
    if (!sessionsByBillId.has(session.bill_id)) {
      sessionsByBillId.set(session.bill_id, []);
    }
    sessionsByBillId.get(session.bill_id)!.push(session);
  });
  
  // For each bill_id, keep only the first session and delete duplicates
  const sessionsToDelete: string[] = [];
  
  for (const [billId, sessions] of sessionsByBillId) {
    if (sessions.length > 1) {
      // Keep the first session, delete the rest
      const duplicates = sessions.slice(1);
      sessionsToDelete.push(...duplicates.map(s => s.id));
    }
  }
  
  // Delete duplicate sessions
  if (sessionsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('bill_sessions')
      .delete()
      .in('id', sessionsToDelete);
    
    if (deleteError) {
      console.error('Error deleting duplicate sessions:', deleteError);
      return false;
    }
    
    console.log(`Cleaned up ${sessionsToDelete.length} duplicate sessions for user ${userId}`);
  }
  
  return true;
}