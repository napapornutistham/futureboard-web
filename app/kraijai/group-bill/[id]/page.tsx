"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { initLiff, isLoggedIn, login, getProfile } from '@/app/service/liff.service';
import { useLanguage, LanguageSwitcher } from '@/lib/LanguageContext';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { ArrowLeft, Plus, Users, Calendar, DollarSign, Eye, Edit, Trash2 } from 'lucide-react';
import { 
  GroupBillWithBills, 
  GroupBillMember,
  getGroupBillWithBills, 
  deleteGroupBill,
  getGroupBillMembers,
  addGroupBillMember,
  updateGroupBillMember,
  deleteGroupBillMember,
  removeBillFromGroup
} from '@/app/service/groupBill.service';
import { formatNumber } from '@/app/kraijai/app/utils/billUtils';
import { 
  calculatePersonBalanceWithCharges,
  calculateServiceChargeAmount,
  calculateVatAmount,
  calculateTotalWithCharges
} from '@/app/kraijai/app/utils/billUtils';

export default function GroupBillDetailsPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const params = useParams();
  const groupBillId = params.id as string;
  
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [groupBill, setGroupBill] = useState<GroupBillWithBills | null>(null);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showEditMemberModal, setShowEditMemberModal] = useState(false);
  const [showDeleteMemberModal, setShowDeleteMemberModal] = useState(false);
  const [showRemoveBillModal, setShowRemoveBillModal] = useState(false);
  const [showMemberSelectionModal, setShowMemberSelectionModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<GroupBillMember | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<GroupBillMember | null>(null);
  const [billToRemove, setBillToRemove] = useState<any>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  // Form states
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPromptpay, setNewMemberPromptpay] = useState('');
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberPromptpay, setEditMemberPromptpay] = useState('');
  const [nameError, setNameError] = useState('');
  const [memberLoading, setMemberLoading] = useState(false);

  // Tab state
  const [activeTab, setActiveTab] = useState('members'); // 'members' | 'bills'
  const [members, setMembers] = useState<GroupBillMember[]>([]);

  const checkLiff = useCallback(async () => {
    if (!isClient) return;
    
    try {
      await initLiff();
      if (!isLoggedIn()) {
        console.log('User not logged in, attempting to login...');
        try {
          await login();
          if (isLoggedIn()) {
            setLoggedIn(true);
            const profile = await getProfile();
            setUser(profile);
          } else {
            setLoggedIn(false);
            router.replace('/kraijai');
          }
        } catch (loginError) {
          console.error('Login failed:', loginError);
          setLoggedIn(false);
          router.replace('/kraijai');
        }
      } else {
        setLoggedIn(true);
        const profile = await getProfile();
        setUser(profile);
      }
    } catch (err) {
      setLoggedIn(false);
      router.replace('/kraijai');
      console.error('LIFF init error:', err);
    } finally {
      setChecking(false);
    }
  }, [router, isClient]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient) {
      checkLiff();
    }
  }, [checkLiff, isClient]);

  useEffect(() => {
    if (loggedIn && groupBillId) {
      loadGroupBillDetails();
    }
  }, [loggedIn, groupBillId]);

  useEffect(() => {
    if (groupBill) {
      loadGroupMembers();
    }
  }, [groupBill]);

  const loadGroupBillDetails = async () => {
    if (!groupBillId) return;
    
    try {
      setLoading(true);
      const details = await getGroupBillWithBills(groupBillId);
      if (details) {
        setGroupBill(details);
      } else {
        toast.error(t('error'));
        router.push('/kraijai/group-bill');
      }
    } catch (error) {
      console.error('Error loading group bill details:', error);
      toast.error(t('error'));
      router.push('/kraijai/group-bill');
    } finally {
      setLoading(false);
    }
  };

  const loadGroupMembers = async () => {
    if (!groupBill) return;
    
    try {
      const groupMembers = await getGroupBillMembers(groupBill.id);
      setMembers(groupMembers);
    } catch (error) {
      console.error('Error loading group members:', error);
      toast.error(t('error'));
    }
  };

  const handleAddMember = async () => {
    if (!groupBill || !newMemberName.trim()) return;

    setNameError('');
    
    if (!newMemberName.trim()) {
      setNameError(t('nameRequired'));
      return;
    }

    // Check for duplicate names
    const nameExists = members.some(member => 
      member.name.toLowerCase() === newMemberName.trim().toLowerCase()
    );

    if (nameExists) {
      setNameError(t('nameAlreadyExists'));
      return;
    }

    try {
      setMemberLoading(true);
      const newMember = await addGroupBillMember(
        groupBill.id, 
        newMemberName.trim(), 
        newMemberPromptpay.trim() || undefined
      );
      
      if (newMember) {
        setMembers(prev => [...prev, newMember]);
        setShowAddMemberModal(false);
        setNewMemberName('');
        setNewMemberPromptpay('');
        setNameError('');
        toast.success('Member added successfully!');
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error adding member:', error);
      toast.error(t('error'));
    } finally {
      setMemberLoading(false);
    }
  };

  const handleEditMember = async () => {
    if (!selectedMember || !editMemberName.trim()) return;

    setNameError('');
    
    if (!editMemberName.trim()) {
      setNameError(t('nameRequired'));
      return;
    }

    // Check for duplicate names (excluding current member)
    const nameExists = members.some(member => 
      member.id !== selectedMember.id && 
      member.name.toLowerCase() === editMemberName.trim().toLowerCase()
    );

    if (nameExists) {
      setNameError(t('nameAlreadyExists'));
      return;
    }

    try {
      setMemberLoading(true);
      const updatedMember = await updateGroupBillMember(
        selectedMember.id,
        editMemberName.trim(),
        editMemberPromptpay.trim() || undefined
      );
      
      if (updatedMember) {
        setMembers(prev => prev.map(member => 
          member.id === selectedMember.id ? updatedMember : member
        ));
        setShowEditMemberModal(false);
        setSelectedMember(null);
        setEditMemberName('');
        setEditMemberPromptpay('');
        setNameError('');
        toast.success('Member updated successfully!');
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error updating member:', error);
      toast.error(t('error'));
    } finally {
      setMemberLoading(false);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    try {
      setMemberLoading(true);
      const success = await deleteGroupBillMember(memberId);
      
      if (success) {
        setMembers(prev => prev.filter(member => member.id !== memberId));
        setShowDeleteMemberModal(false);
        setMemberToDelete(null);
        toast.success('Member deleted successfully!');
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error deleting member:', error);
      toast.error(t('error'));
    } finally {
      setMemberLoading(false);
    }
  };

  const handleRemoveBill = async (billId: string) => {
    try {
      setMemberLoading(true);
      const success = await removeBillFromGroup(billId);
      
      if (success) {
        // Reload the group bill details to get updated bills list
        await loadGroupBillDetails();
        setShowRemoveBillModal(false);
        setBillToRemove(null);
        toast.success('Bill removed from group successfully!');
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error removing bill from group:', error);
      toast.error(t('error'));
    } finally {
      setMemberLoading(false);
    }
  };

  const openDeleteMemberModal = (member: GroupBillMember) => {
    setMemberToDelete(member);
    setShowDeleteMemberModal(true);
  };

  const openEditMemberModal = (member: GroupBillMember) => {
    setSelectedMember(member);
    setEditMemberName(member.name);
    setEditMemberPromptpay(member.promptpay || '');
    setNameError('');
    setShowEditMemberModal(true);
  };

  const openRemoveBillModal = (bill: any) => {
    setBillToRemove(bill);
    setShowRemoveBillModal(true);
  };

  const openMemberSelectionModal = () => {
    setSelectedMembers([]);
    setShowMemberSelectionModal(true);
  };

  const handleMemberSelection = (memberId: string) => {
    setSelectedMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleProceedToAddBill = () => {
    if (!groupBill) return;
    
    // Pass selected members as URL parameter
    const selectedMemberIds = selectedMembers.join(',');
    const url = selectedMemberIds 
      ? `/kraijai/app?group=${groupBill.id}&members=${selectedMemberIds}`
      : `/kraijai/app?group=${groupBill.id}`;
    
    setShowMemberSelectionModal(false);
    setSelectedMembers([]);
    router.push(url);
  };

  const handleSkipMemberSelection = () => {
    if (!groupBill) return;
    
    setShowMemberSelectionModal(false);
    setSelectedMembers([]);
    router.push(`/kraijai/app?group=${groupBill.id}`);
  };

  // Keyboard handlers for modals
  const handleKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
    }
  };

  const handleEscapeKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (showAddMemberModal) {
        setShowAddMemberModal(false);
        setNewMemberName('');
        setNewMemberPromptpay('');
        setNameError('');
      } else if (showEditMemberModal) {
        setShowEditMemberModal(false);
        setSelectedMember(null);
        setEditMemberName('');
        setEditMemberPromptpay('');
        setNameError('');
      } else if (showDeleteModal) {
        setShowDeleteModal(false);
      } else if (showDeleteMemberModal) {
        setShowDeleteMemberModal(false);
        setMemberToDelete(null);
      } else if (showRemoveBillModal) {
        setShowRemoveBillModal(false);
        setBillToRemove(null);
      } else if (showMemberSelectionModal) {
        setShowMemberSelectionModal(false);
        setSelectedMembers([]);
      }
    }
  };

  const handleDeleteGroupBill = async () => {
    if (!groupBill) return;

    try {
      const success = await deleteGroupBill(groupBill.id);
      
      if (success) {
        setShowDeleteModal(false);
        toast.success(t('groupBillDeleted'));
        router.push('/kraijai/group-bill');
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error deleting group bill:', error);
      toast.error(t('error'));
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calculateBillTotal = (bill: any) => {
    const subtotal = bill.orders.reduce((sum: number, order: any) => sum + order.value, 0);
    
    let total = subtotal;
    if (bill.service_charge_enabled) {
      const serviceChargeAmount = bill.service_charge_calculation_type === 'fixed' 
        ? (bill.service_charge_fixed_amount || 0)
        : (subtotal * (bill.service_charge_percent || 0) / 100);
      total += serviceChargeAmount;
    }
    if (bill.vat_enabled) {
      const vatAmount = bill.vat_calculation_type === 'fixed'
        ? (bill.vat_fixed_amount || 0)
        : (subtotal * (bill.vat_percent || 0) / 100);
      total += vatAmount;
    }
    
    return Math.round(total);
  };

  const calculateGroupSummary = () => {
    if (!groupBill || groupBill.bills.length === 0) {
      return {
        totalAmount: 0,
        totalUsers: 0,
        userBalances: [],
        totalSubtotal: 0,
        totalServiceCharge: 0,
        totalVat: 0
      };
    }

    // Collect all unique people across all bills
    const allPeople = new Map<string, { name: string; promptpay?: string }>();
    let totalSubtotal = 0;
    let totalServiceCharge = 0;
    let totalVat = 0;

    // Process each bill to collect people and calculate totals
    groupBill.bills.forEach(bill => {
      // Add people from this bill
      bill.people.forEach(person => {
        if (!allPeople.has(person.name)) {
          allPeople.set(person.name, { name: person.name, promptpay: person.promptpay });
        }
      });

      // Calculate bill totals
      const billSubtotal = bill.orders.reduce((sum, order) => sum + order.value, 0);
      totalSubtotal += billSubtotal;

      // Calculate service charge for this bill
      if (bill.service_charge_enabled) {
        const serviceChargeAmount = bill.service_charge_calculation_type === 'fixed' 
          ? (bill.service_charge_fixed_amount || 0)
          : (billSubtotal * (bill.service_charge_percent || 0) / 100);
        totalServiceCharge += serviceChargeAmount;
      }

      // Calculate VAT for this bill
      if (bill.vat_enabled) {
        const billServiceCharge = bill.service_charge_enabled ? (
          bill.service_charge_calculation_type === 'fixed' 
            ? (bill.service_charge_fixed_amount || 0)
            : (billSubtotal * (bill.service_charge_percent || 0) / 100)
        ) : 0;
        
        const vatAmount = bill.vat_calculation_type === 'fixed'
          ? (bill.vat_fixed_amount || 0)
          : ((billSubtotal + billServiceCharge) * (bill.vat_percent || 0) / 100);
        totalVat += vatAmount;
      }
    });

    // Calculate per-user balances across all bills
    const userBalances = Array.from(allPeople.values()).map(person => {
      let totalPaid = 0;
      let totalOwes = 0;
      let totalServiceChargeAmount = 0;
      let totalVatAmount = 0;

      // Calculate across all bills
      groupBill.bills.forEach(bill => {
        const personBalance = calculatePersonBalanceWithCharges(
          person.name,
          bill.orders,
          bill.vat_enabled ?? false,
          bill.vat_percent ?? 7,
          bill.service_charge_enabled ?? false,
          bill.service_charge_percent ?? 10,
          bill.vat_calculation_type ?? 'percentage',
          bill.vat_fixed_amount ?? 0,
          bill.service_charge_calculation_type ?? 'percentage',
          bill.service_charge_fixed_amount ?? 0
        );

        totalPaid += personBalance.paid;
        totalOwes += personBalance.owes;
        totalServiceChargeAmount += personBalance.serviceChargeAmount;
        totalVatAmount += personBalance.vatAmount;
      });

      const totalOwesWithCharges = totalOwes + totalServiceChargeAmount + totalVatAmount;
      const balance = totalPaid - totalOwesWithCharges;

      return {
        name: person.name,
        promptpay: person.promptpay,
        paid: Math.round(totalPaid),
        owes: Math.round(totalOwes),
        serviceChargeAmount: Math.round(totalServiceChargeAmount),
        vatAmount: Math.round(totalVatAmount),
        totalOwes: Math.round(totalOwesWithCharges),
        balance: Math.round(balance)
      };
    });

    const totalAmount = totalSubtotal + totalServiceCharge + totalVat;

    return {
      totalAmount: Math.round(totalAmount),
      totalUsers: allPeople.size,
      userBalances,
      totalSubtotal: Math.round(totalSubtotal),
      totalServiceCharge: Math.round(totalServiceCharge),
      totalVat: Math.round(totalVat)
    };
  };

  if (!isClient || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <span className="text-xl font-mono">{t('loading')}</span>
        </div>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <span className="text-xl font-mono">Redirecting to login...</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-300">{t('loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!groupBill) {
    return (
      <div className="min-h-screen bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-300">{t('error')}</p>
            <Link
              href="/kraijai/group-bill"
              className="inline-block mt-4 bg-[#829aff] text-white px-6 py-3 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold"
            >
              {t('back')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
      <div className="max-w-6xl mx-auto p-4 md:p-8">
        {/* Language Switcher */}
        <LanguageSwitcher />

        {/* Header */}
        <div className="mb-8">
          <Link
            href="/kraijai/group-bill"
            className="inline-flex items-center gap-2 text-[#829aff] hover:text-[#6b7cff] transition-colors font-mono mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('back')}
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-mono mb-2">{groupBill.name}</h1>
              {groupBill.description && (
                <p className="text-gray-600 dark:text-gray-300 font-mono mb-2">
                  {groupBill.description}
                </p>
              )}
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(groupBill.created_at)}</span>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={openMemberSelectionModal}
                className="bg-green-500 text-white px-6 py-3 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                {t('createNewBillInGroup')}
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="bg-red-500 text-white px-6 py-3 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold flex items-center gap-2"
              >
                <Trash2 className="w-5 h-5" />
                {t('deleteGroupBill')}
              </button>
            </div>
          </div>
        </div>

        {/* Group Summary Section */}
        {(() => {
          const summary = calculateGroupSummary();
          if (summary.totalAmount === 0) return null;

          return (
            <div className="bg-white/80 dark:bg-gray-800 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] mb-8">
              <div className="p-6">
                <h2 className="text-2xl font-bold font-mono mb-6 text-center">📊 {t('groupBillSummary')}</h2>
                
                {/* Overall Totals */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-[#FBFFE9] dark:bg-gray-700 p-4 rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] text-center">
                    <div className="text-2xl font-bold text-green-600 mb-1">
                      {formatNumber(summary.totalAmount)} {t('thb')}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 font-mono">
                      {t('totalAmount') || 'Total Amount'}
                    </div>
                  </div>
                  
                  <div className="bg-[#FBFFE9] dark:bg-gray-700 p-4 rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] text-center">
                    <div className="text-2xl font-bold text-blue-600 mb-1">
                      {summary.totalUsers}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 font-mono">
                      {t('totalPeople')}
                    </div>
                  </div>
                  
                  <div className="bg-[#FBFFE9] dark:bg-gray-700 p-4 rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] text-center">
                    <div className="text-2xl font-bold text-purple-600 mb-1">
                      {groupBill.bills.length}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 font-mono">
                      {t('totalBills') || 'Total Bills'}
                    </div>
                  </div>
                </div>

                {/* Breakdown */}
                <div className="bg-[#FBFFE9] dark:bg-gray-700 p-4 rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] mb-6">
                  <h3 className="font-bold text-lg mb-3 font-mono">Breakdown</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">{t('subtotal') || 'Subtotal'}:</span>
                      <span className="font-mono font-bold">{formatNumber(summary.totalSubtotal)} {t('thb')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">{t('serviceCharge') || 'Service Charge'}:</span>
                      <span className="font-mono font-bold">{formatNumber(summary.totalServiceCharge)} {t('thb')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">{t('vat') || 'VAT'}:</span>
                      <span className="font-mono font-bold">{formatNumber(summary.totalVat)} {t('thb')}</span>
                    </div>
                  </div>
                </div>

                {/* Per-User Balances */}
                <div className="bg-[#FBFFE9] dark:bg-gray-700 p-4 rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white]">
                  <h3 className="font-bold text-lg mb-3 font-mono">Per-User Balances</h3>
                  <div className="space-y-3">
                    {summary.userBalances.map((user) => (
                      <div
                        key={user.name}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600"
                      >
                        <div className="flex-1 mb-2 sm:mb-0">
                          <div className="font-medium font-mono text-gray-900 dark:text-white">
                            {user.name}
                          </div>
                          {user.promptpay && (
                            <div className="text-sm text-gray-600 dark:text-gray-300">
                              PromptPay: {user.promptpay}
                            </div>
                          )}
                        </div>
                        
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm">
                          <div className="flex gap-2">
                            <span className="text-gray-600 dark:text-gray-300">{t('paid') || 'Paid'}:</span>
                            <span className="font-mono font-bold text-green-600">{formatNumber(user.paid)} {t('thb')}</span>
                          </div>
                          <div className="flex gap-2">
                            <span className="text-gray-600 dark:text-gray-300">{t('owes') || 'Owes'}:</span>
                            <span className="font-mono font-bold text-red-600">{formatNumber(user.totalOwes)} {t('thb')}</span>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-sm font-bold ${
                            user.balance >= 0 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}>
                            {user.balance >= 0 
                              ? `💰 ${formatNumber(user.balance)} ${t('thb')}` 
                              : `💸 ${formatNumber(Math.abs(user.balance))} ${t('thb')}`
                            }
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Tabs */}
        <div className="bg-white/80 dark:bg-gray-800 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] mb-8">
          <div className="border-b-2 border-black dark:border-white">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('members')}
                className={`py-4 px-1 border-b-2 font-mono font-bold text-sm transition-all ${
                  activeTab === 'members'
                    ? 'border-[#829aff] text-[#829aff]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {t('members')} ({members.length})
              </button>
              <button
                onClick={() => setActiveTab('bills')}
                className={`py-4 px-1 border-b-2 font-mono font-bold text-sm transition-all ${
                  activeTab === 'bills'
                    ? 'border-[#829aff] text-[#829aff]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {t('bills')} ({groupBill.bills.length})
              </button>
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'members' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold font-mono">{t('groupMembers')}</h3>
                  <button
                    onClick={() => setShowAddMemberModal(true)}
                    className="bg-[#829aff] text-white px-4 py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono text-center font-bold text-sm"
                  >
                    {t('addMember')}
                  </button>
                </div>

                {members.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    {t('noMembers')}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {members.map((member) => (
                      <div
                        key={member.id}
                        className="flex justify-between items-center p-4 bg-[#FBFFE9] dark:bg-gray-700 rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white]"
                      >
                        <div>
                          <div className="font-medium font-mono text-gray-900 dark:text-white">
                            {member.name}
                          </div>
                          {member.promptpay && (
                            <div className="text-sm text-gray-600 dark:text-gray-300">
                              PromptPay: {member.promptpay}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditMemberModal(member)}
                            className="px-4 py-2 text-sm bg-gray-600 text-white rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono font-bold h-10 flex items-center justify-center min-w-[60px]"
                          >
                            {t('edit')}
                          </button>
                          <button
                            onClick={() => openDeleteMemberModal(member)}
                            className="px-4 py-2 text-sm bg-red-600 text-white rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono font-bold h-10 flex items-center justify-center min-w-[60px]"
                          >
                            {t('delete')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'bills' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold font-mono">{t('billsInGroup')}</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={openMemberSelectionModal}
                      className="bg-[#829aff] text-white px-4 py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono text-center font-bold text-sm flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      {t('createNewBillInGroup')}
                    </button>
                  </div>
                </div>

                {groupBill.bills.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">{t('noBillsInGroup')}</h3>
                    <p className="text-gray-600 dark:text-gray-300 mb-6">{t('addFirstBill')}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {groupBill.bills.map((bill) => (
                      <div
                        key={bill.id}
                        className="bg-[#FBFFE9] dark:bg-gray-700 p-4 rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2 sm:gap-4 mb-2">
                              <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-600 dark:text-gray-300">
                                  {bill.people.length} {t('people')}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <DollarSign className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-600 dark:text-gray-300">
                                  {bill.orders.length} {t('orders')}
                                </span>
                              </div>
                              <div className="text-sm text-gray-500">
                                {formatDate(bill.updated_at)}
                              </div>
                            </div>
                            <div className="text-lg font-bold text-green-600">
                              {formatNumber(calculateBillTotal(bill))} {t('thb')}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/kraijai/share/${bill.id}`}
                              className="flex-1 sm:flex-none sm:w-20 px-3 py-2 text-sm bg-[#829aff] text-white rounded border border-black shadow-[1px_1px_0px_0px_black] hover:shadow-[2px_2px_0px_0px_black] transition-all font-mono font-bold text-center h-10 flex items-center justify-center"
                            >
                              {t('viewMyBills')}
                            </Link>
                            <Link
                              href={`/kraijai/app?bill=${bill.id}`}
                              className="flex-1 sm:flex-none sm:w-16 px-3 py-2 text-sm bg-green-500 text-white rounded border border-black shadow-[1px_1px_0px_0px_black] hover:shadow-[2px_2px_0px_0px_black] transition-all font-mono font-bold text-center h-10 flex items-center justify-center"
                            >
                              {t('edit')}
                            </Link>
                            <button
                              onClick={() => openRemoveBillModal(bill)}
                              className="flex-1 sm:flex-none sm:w-20 px-3 py-2 text-sm bg-red-500 text-white rounded border border-black shadow-[1px_1px_0px_0px_black] hover:shadow-[2px_2px_0px_0px_black] transition-all font-mono font-bold text-center h-10 flex items-center justify-center"
                            >
                              {t('remove')}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Delete Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
              <h2 className="text-2xl font-bold mb-4 text-red-600">{t('deleteGroupBill')}</h2>
              <p className="mb-4">{t('deleteGroupBillConfirm')}</p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleDeleteGroupBill}
                  className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('deleteGroupBill')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Member Modal */}
        {showAddMemberModal && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onKeyDown={handleEscapeKey}
            tabIndex={-1}
          >
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
              <h2 className="text-2xl font-bold mb-4">{t('addMember')}</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 font-mono">
                    {t('name')} *
                  </label>
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, handleAddMember)}
                    className="w-full px-4 py-2 border-2 border-black dark:border-white rounded-lg bg-white dark:bg-gray-800 font-mono focus:outline-none focus:ring-2 focus:ring-[#829aff]"
                    placeholder={t('name')}
                    autoFocus
                  />
                  {nameError && (
                    <p className="text-red-500 text-sm mt-1 font-mono">{nameError}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 font-mono">
                    {t('promptpay')} ({t('promptpayOptional')})
                  </label>
                  <input
                    type="text"
                    value={newMemberPromptpay}
                    onChange={(e) => setNewMemberPromptpay(e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, handleAddMember)}
                    className="w-full px-4 py-2 border-2 border-black dark:border-white rounded-lg bg-white dark:bg-gray-800 font-mono focus:outline-none focus:ring-2 focus:ring-[#829aff]"
                    placeholder={t('promptpay')}
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end mt-6">
                <button
                  onClick={() => {
                    setShowAddMemberModal(false);
                    setNewMemberName('');
                    setNewMemberPromptpay('');
                    setNameError('');
                  }}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleAddMember}
                  disabled={memberLoading}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {memberLoading ? t('loading') : t('add')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Member Modal */}
        {showDeleteMemberModal && memberToDelete && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onKeyDown={handleEscapeKey}
            tabIndex={-1}
          >
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
              <h2 className="text-2xl font-bold mb-4 text-red-600">{t('delete')} {t('member')}</h2>
              <p className="mb-4">
                {t('deleteConfirmationMessage')} <strong>{memberToDelete.name}</strong>?
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowDeleteMemberModal(false);
                    setMemberToDelete(null);
                  }}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={() => handleDeleteMember(memberToDelete.id)}
                  disabled={memberLoading}
                  className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {memberLoading ? t('loading') : t('delete')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Member Modal */}
        {showEditMemberModal && selectedMember && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onKeyDown={handleEscapeKey}
            tabIndex={-1}
          >
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
              <h2 className="text-2xl font-bold mb-4">{t('editPerson')}</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 font-mono">
                    {t('name')} *
                  </label>
                  <input
                    type="text"
                    value={editMemberName}
                    onChange={(e) => setEditMemberName(e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, handleEditMember)}
                    className="w-full px-4 py-2 border-2 border-black dark:border-white rounded-lg bg-white dark:bg-gray-800 font-mono focus:outline-none focus:ring-2 focus:ring-[#829aff]"
                    placeholder={t('name')}
                    autoFocus
                  />
                  {nameError && (
                    <p className="text-red-500 text-sm mt-1 font-mono">{nameError}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 font-mono">
                    {t('promptpay')} ({t('promptpayOptional')})
                  </label>
                  <input
                    type="text"
                    value={editMemberPromptpay}
                    onChange={(e) => setEditMemberPromptpay(e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, handleEditMember)}
                    className="w-full px-4 py-2 border-2 border-black dark:border-white rounded-lg bg-white dark:bg-gray-800 font-mono focus:outline-none focus:ring-2 focus:ring-[#829aff]"
                    placeholder={t('promptpay')}
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end mt-6">
                <button
                  onClick={() => {
                    setShowEditMemberModal(false);
                    setSelectedMember(null);
                    setEditMemberName('');
                    setEditMemberPromptpay('');
                    setNameError('');
                  }}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleEditMember}
                  disabled={memberLoading}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {memberLoading ? t('loading') : t('save')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Remove Bill Modal */}
        {showRemoveBillModal && billToRemove && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onKeyDown={handleEscapeKey}
            tabIndex={-1}
          >
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
              <h2 className="text-2xl font-bold mb-4 text-red-600">{t('remove')} {t('bill')}</h2>
              <p className="mb-4">
                {t('removeBillFromGroupConfirm')} <strong>{billToRemove.name || `Bill ${billToRemove.id.slice(0, 8)}`}</strong>?
              </p>
              <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
                {t('removeBillFromGroupNote')}
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowRemoveBillModal(false);
                    setBillToRemove(null);
                  }}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={() => handleRemoveBill(billToRemove.id)}
                  disabled={memberLoading}
                  className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {memberLoading ? t('loading') : t('remove')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Member Selection Modal */}
        {showMemberSelectionModal && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onKeyDown={handleEscapeKey}
            tabIndex={-1}
          >
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
              <h2 className="text-2xl font-bold mb-4">Select Members</h2>
              <p className="mb-4 text-gray-600 dark:text-gray-300">
                {t('selectMembersForBill') || 'Select members to add to your bill'}
              </p>
              
              {members.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>{t('noMembers')}</p>
                  <p className="text-sm mt-2">{t('addMember')}</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto mb-6">
                  {members.map((member) => (
                    <label
                      key={member.id}
                      className="flex items-center p-3 bg-[#FBFFE9] dark:bg-gray-700 rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] cursor-pointer hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(member.id)}
                        onChange={() => handleMemberSelection(member.id)}
                        className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2 mr-3"
                      />
                      <div className="flex-1">
                        <div className="font-medium font-mono text-gray-900 dark:text-white">
                          {member.name}
                        </div>
                        {member.promptpay && (
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            PromptPay: {member.promptpay}
                          </div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              )}
              
              <div className="flex gap-2 justify-end">
                <button
                  onClick={handleSkipMemberSelection}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('skip')}
                </button>
                <button
                  onClick={handleProceedToAddBill}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  {t('createNewBillInGroup')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 