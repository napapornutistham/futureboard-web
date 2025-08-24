import { supabase } from '@/lib/supabaseClient';

export interface GroupBill {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
}

export interface GroupBillMember {
  id: string;
  group_bill_id: string;
  name: string;
  promptpay?: string;
  created_at: string;
  updated_at: string;
}

export interface GroupBillWithBills extends GroupBill {
  bills: Array<{
    id: string;
    people: Array<{
      name: string;
      value: number;
      promptpay?: string;
    }>;
    orders: Array<{
      name: string;
      value: number;
      selectedPeople: string[];
      payer: string;
    }>;
    payment_info: {
      accountName: string;
      promptpay: string;
      fullName: string;
      bankName: string;
    };
    expires_at: string;
    updated_at: string;
    vat_enabled?: boolean;
    vat_percent?: number;
    vat_calculation_type?: 'percentage' | 'fixed';
    vat_fixed_amount?: number;
    service_charge_enabled?: boolean;
    service_charge_percent?: number;
    service_charge_calculation_type?: 'percentage' | 'fixed';
    service_charge_fixed_amount?: number;
  }>;
}

export async function getUserIdFromLineId(lineUserId: string): Promise<string | null> {
  const { data: user, error } = await supabase
    .from('users')
    .select('id')
    .eq('line_user_id', lineUserId)
    .single();

  if (error || !user) {
    console.error('User not found:', error);
    return null;
  }

  return user.id;
}

export async function createGroupBill(lineUserId: string, name: string, description?: string): Promise<GroupBill | null> {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }

  const { data: groupBill, error } = await supabase
    .from('group_bills')
    .insert({
      user_id: userId,
      name,
      description,
      is_active: true
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating group bill:', error);
    return null;
  }

  return groupBill;
}

export async function getUserGroupBills(lineUserId: string): Promise<GroupBill[]> {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return [];
  }

  const { data: groupBills, error } = await supabase
    .from('group_bills')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching group bills:', error);
    return [];
  }

  return groupBills || [];
}

export async function getGroupBillWithBills(groupBillId: string): Promise<GroupBillWithBills | null> {
  try {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Group bill fetch timeout')), 5000)
    );

    const fetchPromise = (async () => {
      // First get the group bill
      const { data: groupBill, error: groupError } = await supabase
        .from('group_bills')
        .select('*')
        .eq('id', groupBillId)
        .single();

      if (groupError || !groupBill) {
        console.error('Error fetching group bill:', groupError);
        return null;
      }

      // Then get all bills in this group with limit
      const { data: bills, error: billsError } = await supabase
        .from('shared_bills')
        .select('*')
        .eq('group_bill_id', groupBillId)
        .order('created_at', { ascending: false })
        .limit(50); // Add limit to prevent large queries

      if (billsError) {
        console.error('Error fetching bills in group:', billsError);
        return null;
      }

      return {
        ...groupBill,
        bills: bills || []
      };
    })();

    return await Promise.race([fetchPromise, timeoutPromise]) as GroupBillWithBills | null;
  } catch (error) {
    console.error('Error in getGroupBillWithBills:', error);
    return null;
  }
}

export async function updateGroupBill(groupBillId: string, name: string, description?: string): Promise<GroupBill | null> {
  const { data: groupBill, error } = await supabase
    .from('group_bills')
    .update({
      name,
      description,
      updated_at: new Date().toISOString()
    })
    .eq('id', groupBillId)
    .select()
    .single();

  if (error) {
    console.error('Error updating group bill:', error);
    return null;
  }

  return groupBill;
}

export async function deleteGroupBill(groupBillId: string): Promise<boolean> {
  // Delete all bills in the group first (cascade)
  const { error: billsError } = await supabase
    .from('shared_bills')
    .delete()
    .eq('group_bill_id', groupBillId);

  if (billsError) {
    console.error('Error deleting bills in group:', billsError);
    return false;
  }

  // Then delete the group bill
  const { error } = await supabase
    .from('group_bills')
    .delete()
    .eq('id', groupBillId);

  if (error) {
    console.error('Error deleting group bill:', error);
    return false;
  }

  return true;
}

export async function getUserBillsNotInGroup(lineUserId: string): Promise<any[]> {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return [];
  }

  // Get all bill IDs that belong to this user through bill_sessions
  const { data: userBillSessions, error: sessionsError } = await supabase
    .from('bill_sessions')
    .select('bill_id')
    .eq('user_id', userId);

  if (sessionsError) {
    console.error('Error fetching user bill sessions:', sessionsError);
    return [];
  }

  if (!userBillSessions || userBillSessions.length === 0) {
    return [];
  }

  const userBillIds = userBillSessions.map(session => session.bill_id);

  // Get all bills that belong to this user and are not in any group
  const { data: bills, error } = await supabase
    .from('shared_bills')
    .select('*')
    .in('id', userBillIds)
    .is('group_bill_id', null)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user bills not in group:', error);
    return [];
  }

  return bills || [];
}

export async function addBillToGroup(billId: string, groupBillId: string, selectedMemberNames?: string[]): Promise<boolean> {
  try {
    // First, add the bill to the group
    const { error: updateError } = await supabase
      .from('shared_bills')
      .update({
        group_bill_id: groupBillId,
        updated_at: new Date().toISOString()
      })
      .eq('id', billId);

    if (updateError) {
      console.error('Error adding bill to group:', updateError);
      return false;
    }

    // If selected members are provided, update the bill's people with those members
    if (selectedMemberNames && selectedMemberNames.length > 0) {
      // Get the group members to get their promptpay info
      const groupMembers = await getGroupBillMembers(groupBillId);
      const selectedMembers = groupMembers.filter(member => 
        selectedMemberNames.includes(member.name)
      );

      // Create people array for the bill
      const peopleForBill = selectedMembers.map(member => ({
        name: member.name,
        value: 0,
        promptpay: member.promptpay
      }));

      // Update the bill's people
      const { error: peopleError } = await supabase
        .from('shared_bills')
        .update({
          people: peopleForBill,
          updated_at: new Date().toISOString()
        })
        .eq('id', billId);

      if (peopleError) {
        console.error('Error updating bill people:', peopleError);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Error in addBillToGroup:', error);
    return false;
  }
}

export async function removeBillFromGroup(billId: string): Promise<boolean> {
  const { error } = await supabase
    .from('shared_bills')
    .update({
      group_bill_id: null,
      updated_at: new Date().toISOString()
    })
    .eq('id', billId);

  if (error) {
    console.error('Error removing bill from group:', error);
    return false;
  }

  return true;
}

export async function createNewBillInGroup(lineUserId: string, groupBillId: string): Promise<string | null> {
  const userId = await getUserIdFromLineId(lineUserId);
  if (!userId) {
    console.error('User not found');
    return null;
  }

  try {
    // Import the createNewBill function from databaseUtils
    const { createNewBill } = await import('@/app/kraijai/app/utils/databaseUtils');
    const newBill = await createNewBill(groupBillId);
    return newBill.id;
  } catch (error) {
    console.error('Error creating new bill in group:', error);
    return null;
  }
}

export function calculateGroupBillStats(groupBill: GroupBillWithBills) {
  const totalBills = groupBill.bills.length;
  let totalAmount = 0;
  let totalPeople = 0;
  let totalOrders = 0;
  const uniquePeople = new Set<string>();

  groupBill.bills.forEach(bill => {
    // Calculate total amount for this bill
    const billSubtotal = bill.orders.reduce((sum, order) => sum + order.value, 0);
    
    // Add VAT and service charge if enabled
    let billTotal = billSubtotal;
    if (bill.service_charge_enabled) {
      const serviceChargeAmount = bill.service_charge_calculation_type === 'fixed' 
        ? (bill.service_charge_fixed_amount || 0)
        : (billSubtotal * (bill.service_charge_percent || 0) / 100);
      billTotal += serviceChargeAmount;
    }
    if (bill.vat_enabled) {
      const vatAmount = bill.vat_calculation_type === 'fixed'
        ? (bill.vat_fixed_amount || 0)
        : (billSubtotal * (bill.vat_percent || 0) / 100);
      billTotal += vatAmount;
    }
    
    totalAmount += billTotal;
    totalOrders += bill.orders.length;
    
    // Count unique people
    bill.people.forEach(person => {
      uniquePeople.add(person.name);
    });
  });

  totalPeople = uniquePeople.size;
  const averagePerBill = totalBills > 0 ? totalAmount / totalBills : 0;
  const averagePerPerson = totalPeople > 0 ? totalAmount / totalPeople : 0;

  return {
    totalBills,
    totalAmount: Math.round(totalAmount),
    totalPeople,
    totalOrders,
    averagePerBill: Math.round(averagePerBill),
    averagePerPerson: Math.round(averagePerPerson)
  };
}

export async function getGroupBillMembers(groupBillId: string): Promise<GroupBillMember[]> {
  const { data: members, error } = await supabase
    .from('group_bill_members')
    .select('*')
    .eq('group_bill_id', groupBillId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching group bill members:', error);
    return [];
  }

  return members || [];
}

export async function addGroupBillMember(groupBillId: string, name: string, promptpay?: string): Promise<GroupBillMember | null> {
  const { data: member, error } = await supabase
    .from('group_bill_members')
    .insert({
      group_bill_id: groupBillId,
      name,
      promptpay
    })
    .select()
    .single();

  if (error) {
    console.error('Error adding group bill member:', error);
    return null;
  }

  return member;
}

export async function updateGroupBillMember(memberId: string, name: string, promptpay?: string): Promise<GroupBillMember | null> {
  const { data: member, error } = await supabase
    .from('group_bill_members')
    .update({
      name,
      promptpay,
      updated_at: new Date().toISOString()
    })
    .eq('id', memberId)
    .select()
    .single();

  if (error) {
    console.error('Error updating group bill member:', error);
    return null;
  }

  return member;
}

export async function deleteGroupBillMember(memberId: string): Promise<boolean> {
  const { error } = await supabase
    .from('group_bill_members')
    .delete()
    .eq('id', memberId);

  if (error) {
    console.error('Error deleting group bill member:', error);
    return false;
  }

  return true;
} 

export async function addGlobalMembersToGroupBill(groupBillId: string, globalMemberIds: string[]): Promise<boolean> {
  try {
    // Get the global members by IDs
    const { getGlobalMembersByIds } = await import('@/app/service/globalMember.service');
    const globalMembers = await getGlobalMembersByIds(globalMemberIds);
    
    if (globalMembers.length === 0) {
      console.error('No global members found for the provided IDs');
      return false;
    }

    // Add each global member to the group bill
    const memberPromises = globalMembers.map(member => 
      addGroupBillMember(groupBillId, member.name, member.promptpay || undefined)
    );

    const results = await Promise.all(memberPromises);
    const successCount = results.filter(result => result !== null).length;

    console.log(`Successfully added ${successCount} out of ${globalMembers.length} members to group bill`);
    return successCount > 0;
  } catch (error) {
    console.error('Error adding global members to group bill:', error);
    return false;
  }
} 