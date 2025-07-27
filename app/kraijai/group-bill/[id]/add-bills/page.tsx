"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { initLiff, isLoggedIn, login, getProfile } from '@/app/service/liff.service';
import { useLanguage, LanguageSwitcher } from '@/lib/LanguageContext';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { ArrowLeft, Plus, Users, Check, X, SkipForward } from 'lucide-react';
import { 
  GroupBillWithBills, 
  GroupBillMember,
  getGroupBillWithBills, 
  getUserBillsNotInGroup,
  getGroupBillMembers,
  addBillToGroup
} from '@/app/service/groupBill.service';

interface Bill {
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
  created_at: string;
}

export default function AddBillsToGroupPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const params = useParams();
  const groupBillId = params.id as string;
  
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [groupBill, setGroupBill] = useState<GroupBillWithBills | null>(null);
  const [availableBills, setAvailableBills] = useState<Bill[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupBillMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  // Modal states
  const [showMemberSelectionModal, setShowMemberSelectionModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);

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
      loadData();
    }
  }, [loggedIn, groupBillId]);

  const loadData = async () => {
    if (!groupBillId || !user?.userId) return;
    
    try {
      setLoading(true);
      
      // Load group bill details
      const groupBillDetails = await getGroupBillWithBills(groupBillId);
      if (!groupBillDetails) {
        toast.error(t('error'));
        router.push('/kraijai/group-bill');
        return;
      }
      setGroupBill(groupBillDetails);

      // Load group members
      const members = await getGroupBillMembers(groupBillId);
      setGroupMembers(members);

      // Load available bills
      const bills = await getUserBillsNotInGroup(user.userId);
      setAvailableBills(bills);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error(t('error'));
      router.push('/kraijai/group-bill');
    } finally {
      setLoading(false);
    }
  };

  const openMemberSelectionModal = (bill: Bill) => {
    setSelectedBill(bill);
    setSelectedMembers([]);
    setShowMemberSelectionModal(true);
  };

  const toggleMemberSelection = (memberName: string) => {
    setSelectedMembers(prev => 
      prev.includes(memberName)
        ? prev.filter(name => name !== memberName)
        : [...prev, memberName]
    );
  };

  const handleAddBillToGroup = async (skipMembers: boolean = false) => {
    if (!selectedBill || !groupBillId) return;

    try {
      setProcessing(true);
      
      const memberNames = skipMembers ? undefined : selectedMembers;
      const success = await addBillToGroup(selectedBill.id, groupBillId, memberNames);
      
      if (success) {
        // Remove the bill from available bills
        setAvailableBills(prev => prev.filter(bill => bill.id !== selectedBill.id));
        
        // Reload group bill to show the new bill
        await loadData();
        
        setShowMemberSelectionModal(false);
        setSelectedBill(null);
        setSelectedMembers([]);
        
        toast.success(skipMembers ? 'Bill added to group without members!' : 'Bill added to group with selected members!');
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error adding bill to group:', error);
      toast.error(t('error'));
    } finally {
      setProcessing(false);
    }
  };

  const handleSkipMembers = () => {
    handleAddBillToGroup(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getBillSummary = (bill: Bill) => {
    const totalPeople = bill.people.length;
    const totalOrders = bill.orders.length;
    const totalAmount = bill.orders.reduce((sum, order) => sum + order.value, 0);
    
    return `${totalPeople} people, ${totalOrders} orders, ${totalAmount.toLocaleString()} THB`;
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <span className="text-xl font-mono">Loading...</span>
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

  return (
    <div className="min-h-screen bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
      <div className="max-w-6xl mx-auto p-4 md:p-8">
        {/* Language Switcher */}
        <LanguageSwitcher />

        {/* Header */}
        <div className="mb-8">
          <Link
            href={`/kraijai/group-bill/${groupBillId}`}
            className="inline-flex items-center gap-2 text-[#829aff] hover:text-[#6b7cff] transition-colors font-mono mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('back')}
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-mono mb-2">{t('addBillsToGroup')}</h1>
              <p className="text-gray-600 dark:text-gray-300 font-mono">
                {groupBill?.name}
              </p>
            </div>
          </div>
        </div>

        {/* Available Bills */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
            <span className="text-xl font-mono">Loading bills...</span>
          </div>
        ) : availableBills.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">{t('noAvailableBills')}</h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              {t('noAvailableBillsDescription')}
            </p>
            <Link
              href={`/kraijai/app?group=${groupBillId}`}
              className="bg-[#829aff] text-white px-6 py-3 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold"
            >
              Create New Bill in Group
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold font-mono mb-4">{t('addBillsToGroup')}</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {availableBills.map((bill) => (
                <div
                  key={bill.id}
                  className="bg-white dark:bg-gray-800 p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all"
                >
                  <div className="mb-4">
                    <h3 className="font-bold text-lg mb-2">Bill #{bill.id.slice(0, 8)}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                      {getBillSummary(bill)}
                    </p>
                    <p className="text-xs text-gray-500">
                      Created: {formatDate(bill.created_at)}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => openMemberSelectionModal(bill)}
                    className="w-full bg-[#829aff] text-white px-4 py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono text-center font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add to Group
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Member Selection Modal */}
        {showMemberSelectionModal && selectedBill && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg border-2 border-black shadow-[8px_8px_0px_0px_black] max-w-md w-full max-h-[80vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold font-mono">{t('selectGroupMembers')}</h3>
                  <button
                    onClick={() => setShowMemberSelectionModal(false)}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                    {t('selectMembersForBill')}
                  </p>
                  <p className="text-xs text-gray-500 mb-4">
                    Bill #{selectedBill.id.slice(0, 8)}
                  </p>
                </div>

                {groupMembers.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-300 mb-4">
                      {t('noMembersInGroup')}
                    </p>
                    <button
                      onClick={handleSkipMembers}
                      disabled={processing}
                      className="bg-gray-500 text-white px-4 py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono font-bold flex items-center gap-2 mx-auto"
                    >
                                              <SkipForward className="w-4 h-4" />
                        {t('skip')}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 mb-6 max-h-60 overflow-y-auto">
                      {groupMembers.map((member) => (
                        <label
                          key={member.id}
                          className="flex items-center p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedMembers.includes(member.name)}
                            onChange={() => toggleMemberSelection(member.name)}
                            className="mr-3 w-4 h-4 text-[#829aff] bg-gray-100 border-gray-300 rounded focus:ring-[#829aff] focus:ring-2"
                          />
                          <div className="flex-1">
                            <div className="font-medium">{member.name}</div>
                            {member.promptpay && (
                              <div className="text-sm text-gray-500">
                                PromptPay: {member.promptpay}
                              </div>
                            )}
                          </div>
                          {selectedMembers.includes(member.name) && (
                            <Check className="w-5 h-5 text-green-500" />
                          )}
                        </label>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={handleSkipMembers}
                        disabled={processing}
                        className="flex-1 bg-gray-500 text-white px-4 py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono font-bold flex items-center justify-center gap-2"
                      >
                        <SkipForward className="w-4 h-4" />
                        {t('skip')}
                      </button>
                      <button
                        onClick={() => handleAddBillToGroup(false)}
                        disabled={processing}
                        className="flex-1 bg-[#829aff] text-white px-4 py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono font-bold flex items-center justify-center gap-2"
                      >
                        {processing ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                        Add Bill
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 