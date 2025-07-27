import { supabase } from '@/lib/supabaseClient';

// Database utility functions

export const cleanupOrphanedEmptyBills = async () => {
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Cleanup timeout')), 5000)
    );

    const cleanupPromise = (async () => {
      // First, get all active bill IDs from sessions
      const { data: activeBillIds, error: activeError } = await supabase
        .from('bill_sessions')
        .select('bill_id')
        .eq('is_active', true)
        .limit(1000); // Add limit to prevent large queries

      if (activeError) {
        console.error('Error fetching active bill IDs:', activeError);
        return;
      }

      const activeBillIdSet = new Set(activeBillIds?.map(session => session.bill_id) || []);

      // Then get all empty bills with limit (excluding group bills)
      const { data: emptyBills, error: emptyError } = await supabase
        .from('shared_bills')
        .select('id')
        .eq('people', '[]')
        .eq('orders', '[]')
        .is('group_bill_id', null) // Only get bills that are NOT in a group
        .order('created_at', { ascending: false })
        .limit(100); // Limit to prevent large queries

      if (emptyError) {
        console.error('Error fetching empty bills:', emptyError);
        return;
      }

      // Filter out bills that are associated with active sessions
      const orphanedBills = emptyBills?.filter(bill => !activeBillIdSet.has(bill.id)) || [];

      if (orphanedBills.length > 1) { // Only cleanup if more than 1 orphaned bill
        console.log(`Found ${orphanedBills.length} orphaned empty bills, cleaning up...`);
        
        // Keep only the most recent empty bill, delete the rest
        const billsToDelete = orphanedBills.slice(1); // Keep the first (most recent) one
        const billIdsToDelete = billsToDelete.map(bill => bill.id);
        
        if (billIdsToDelete.length > 0) {
          const { error: deleteError } = await supabase
            .from('shared_bills')
            .delete()
            .in('id', billIdsToDelete);

          if (deleteError) {
            console.error('Error deleting orphaned empty bills:', deleteError);
          } else {
            console.log(`Cleaned up ${billIdsToDelete.length} orphaned empty bills`);
          }
        }
      }
    })();

    await Promise.race([cleanupPromise, timeoutPromise]);
  } catch (error) {
    console.error('Error in cleanupOrphanedEmptyBills:', error);
    // Don't throw error to prevent app from hanging
  }
};

export const getDatabaseUserId = async (lineUserId: string) => {
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('id')
    .eq('line_user_id', lineUserId)
    .maybeSingle();

  if (userError || !userData) {
    console.error('Error getting user ID:', userError);
    throw new Error('Failed to verify user');
  }

  return userData.id;
};

export const verifyBillOwnership = async (userId: string, billId: string) => {
  const { data: sessionData, error: sessionError } = await supabase
    .from('bill_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('bill_id', billId)
    .maybeSingle();

  if (sessionError) {
    console.error('Error checking bill ownership:', sessionError);
    throw new Error('Failed to verify bill ownership');
  }

  if (!sessionData) {
    throw new Error('User does not own this bill');
  }

  return true;
};

export const findExistingEmptyBill = async (userBillIds: string[]) => {
  if (userBillIds.length === 0) return null;

  const { data: existingEmptyBills, error: fetchError } = await supabase
    .from('shared_bills')
    .select('id')
    .eq('people', '[]')
    .eq('orders', '[]')
    .is('group_bill_id', null) // Only get bills that are NOT in a group
    .in('id', userBillIds)
    .order('created_at', { ascending: false })
    .limit(1);

  if (fetchError) {
    console.error('Error checking for existing empty bills:', fetchError);
    throw new Error('Failed to check for existing bills');
  }

  return existingEmptyBills?.[0] || null;
};

export const getUserBillSessions = async (userId: string) => {
  const { data: userSessions, error: sessionError } = await supabase
    .from('bill_sessions')
    .select('bill_id')
    .eq('user_id', userId);

  if (sessionError) {
    console.error('Error fetching user sessions:', sessionError);
    throw new Error('Failed to check for existing bills');
  }

  return userSessions?.map(session => session.bill_id) || [];
};

export const checkExistingSession = async (userId: string, billId: string) => {
  const { data: existingSession, error: sessionCheckError } = await supabase
    .from('bill_sessions')
    .select('id')
    .eq('user_id', userId)
    .eq('bill_id', billId)
    .eq('is_active', true)
    .maybeSingle();

  if (sessionCheckError) {
    console.error('Error checking existing session:', sessionCheckError);
    return null;
  }

  return existingSession;
};

export const createNewBill = async (groupBillId?: string) => {
  const { data: newBill, error: createError } = await supabase
    .from('shared_bills')
    .insert({
      people: [],
      orders: [],
      payment_info: {
        accountName: '',
        promptpay: '',
        fullName: '',
        bankName: '',
      },
      vat_enabled: true,
      vat_percent: 7,
      vat_calculation_type: 'percentage',
      vat_fixed_amount: 0,
      service_charge_enabled: true,
      service_charge_percent: 10,
      service_charge_calculation_type: 'percentage',
      service_charge_fixed_amount: 0,
      group_bill_id: groupBillId || null,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (createError) {
    console.error('Error creating new bill:', createError);
    throw new Error('Failed to create new bill');
  }

  return newBill;
};

export const updateBillData = async (
  billId: string, 
  people: any[], 
  orders: any[], 
  paymentInfo: any,
  vatEnabled: boolean = false,
  vatPercent: number = 7,
  vatCalculationType: 'percentage' | 'fixed' = 'percentage',
  vatFixedAmount: number = 0,
  serviceChargeEnabled: boolean = false,
  serviceChargePercent: number = 10,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
  const { error } = await supabase
    .from('shared_bills')
    .update({
      people,
      orders,
      payment_info: paymentInfo,
      vat_enabled: vatEnabled,
      vat_percent: vatPercent,
      vat_calculation_type: vatCalculationType,
      vat_fixed_amount: vatFixedAmount,
      service_charge_enabled: serviceChargeEnabled,
      service_charge_percent: serviceChargePercent,
      service_charge_calculation_type: serviceChargeCalculationType,
      service_charge_fixed_amount: serviceChargeFixedAmount,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('id', billId);

  if (error) {
    console.error('Error updating bill data:', error);
    throw new Error('Failed to save changes');
  }
}; 