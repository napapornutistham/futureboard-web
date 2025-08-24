"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { initLiff, isLoggedIn, login, getProfile } from '@/app/service/liff.service';
import { useLanguage, LanguageSwitcher } from '@/lib/LanguageContext';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { ArrowLeft, Plus, Users, Edit, Trash2, Eye, Calendar, DollarSign, BarChart3, Check, X } from 'lucide-react';
import { GlobalMembersPanel } from '@/app/kraijai/app/components/GlobalMembersPanel';
import { 
  GroupBill, 
  getUserGroupBills, 
  createGroupBill, 
  deleteGroupBill,
  updateGroupBill,
  getGroupBillWithBills,
  calculateGroupBillStats,
  addGlobalMembersToGroupBill
} from '@/app/service/groupBill.service';
import { formatNumber } from '@/app/kraijai/app/utils/billUtils';
import { GlobalMember, getGlobalMembers } from '@/app/service/globalMember.service';

// Add Member interface
interface Member {
  id: string;
  name: string;
  promptpay: string;
  created_at: string;
  updated_at: string;
}

export default function GroupBillPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [groupBills, setGroupBills] = useState<GroupBill[]>([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [detailedGroupBills, setDetailedGroupBills] = useState<any[]>([]);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMemberSelectionModal, setShowMemberSelectionModal] = useState(false);
  const [selectedGroupBill, setSelectedGroupBill] = useState<GroupBill | null>(null);

  // Form states
  const [groupBillName, setGroupBillName] = useState('');
  const [groupBillDescription, setGroupBillDescription] = useState('');
  const [nameError, setNameError] = useState('');

  // Member selection states
  const [globalMembers, setGlobalMembers] = useState<GlobalMember[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Slide panel state
  const [isPanelOpen, setIsPanelOpen] = useState(false);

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
    if (loggedIn && user) {
      loadGroupBills();
    }
  }, [loggedIn, user]);

  const loadGroupBills = async () => {
    if (!user?.userId) return;
    
    try {
      setLoading(true);
      const bills = await getUserGroupBills(user.userId);
      setGroupBills(bills);
      
      // Load detailed data for stats calculation
      const detailedBills = await Promise.all(
        bills.map(async (bill) => {
          try {
            return await getGroupBillWithBills(bill.id);
          } catch (error) {
            console.error(`Error loading detailed data for group bill ${bill.id}:`, error);
            return null;
          }
        })
      );
      
      const validDetailedBills = detailedBills.filter(bill => bill !== null);
      setDetailedGroupBills(validDetailedBills);
      
    } catch (error) {
      console.error('Error loading group bills:', error);
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroupBill = async () => {
    if (!user?.userId) return;

    setNameError('');
    
    if (!groupBillName.trim()) {
      setNameError(t('groupBillNameRequired'));
      return;
    }

    try {
      const newGroupBill = await createGroupBill(user.userId, groupBillName.trim(), groupBillDescription.trim() || undefined);
      
      if (newGroupBill) {
        // If members were selected, add them to the group bill
        if (selectedMembers.length > 0) {
          try {
            await addGlobalMembersToGroupBill(newGroupBill.id, selectedMembers);
          } catch (error) {
            console.error('Error adding members to group bill:', error);
            // Continue anyway, the group bill was created successfully
          }
        }

        setGroupBills(prev => [newGroupBill, ...prev]);
        setShowCreateModal(false);
        setGroupBillName('');
        setGroupBillDescription('');
        setNameError('');
        
        // If members were selected, redirect to bill creation with pre-selected members
        if (selectedMembers.length > 0) {
          const selectedMemberIds = selectedMembers.join(',');
          router.push(`/kraijai/app?group=${newGroupBill.id}&members=${selectedMemberIds}`);
        } else {
          toast.success(t('groupBillCreated'));
        }
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error creating group bill:', error);
      toast.error(t('error'));
    }
  };

  const handleEditGroupBill = async () => {
    if (!selectedGroupBill) return;

    setNameError('');
    
    if (!groupBillName.trim()) {
      setNameError(t('groupBillNameRequired'));
      return;
    }

    try {
      const updatedGroupBill = await updateGroupBill(selectedGroupBill.id, groupBillName.trim(), groupBillDescription.trim() || undefined);
      
      if (updatedGroupBill) {
        setGroupBills(prev => prev.map(bill => 
          bill.id === selectedGroupBill.id ? updatedGroupBill : bill
        ));
        setShowEditModal(false);
        setSelectedGroupBill(null);
        setGroupBillName('');
        setGroupBillDescription('');
        setNameError('');
        toast.success(t('groupBillUpdated'));
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error updating group bill:', error);
      toast.error(t('error'));
    }
  };

  const handleDeleteGroupBill = async () => {
    if (!selectedGroupBill) return;

    try {
      const success = await deleteGroupBill(selectedGroupBill.id);
      
      if (success) {
        setGroupBills(prev => prev.filter(bill => bill.id !== selectedGroupBill.id));
        setShowDeleteModal(false);
        setSelectedGroupBill(null);
        toast.success(t('groupBillDeleted'));
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      console.error('Error deleting group bill:', error);
      toast.error(t('error'));
    }
  };

  const openCreateModal = () => {
    setShowCreateModal(true);
    setGroupBillName('');
    setGroupBillDescription('');
    setNameError('');
  };

  const openMemberSelectionModal = async () => {
    try {
      setLoadingMembers(true);
      const members = await getGlobalMembers();
      setGlobalMembers(members);
      setSelectedMembers([]);
      setMemberSearchTerm('');
      setShowMemberSelectionModal(true);
    } catch (error) {
      console.error('Error loading global members:', error);
      toast.error('Error loading members');
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleMemberSelection = (memberId: string) => {
    setSelectedMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleProceedToCreateGroupBill = () => {
    setShowMemberSelectionModal(false);
    setShowCreateModal(true);
  };

  const filteredMembers = globalMembers.filter(member =>
    member.name.toLowerCase().includes(memberSearchTerm.toLowerCase()) ||
    (member.promptpay && member.promptpay.includes(memberSearchTerm))
  );

  const openEditModal = (groupBill: GroupBill) => {
    setSelectedGroupBill(groupBill);
    setGroupBillName(groupBill.name);
    setGroupBillDescription(groupBill.description || '');
    setNameError('');
    setShowEditModal(true);
  };

  const openDeleteModal = (groupBill: GroupBill) => {
    setSelectedGroupBill(groupBill);
    setShowDeleteModal(true);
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



  if (!isClient || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <span className="text-lg sm:text-xl font-mono">{t('loading')}</span>
        </div>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <span className="text-lg sm:text-xl font-mono">Redirecting to login...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100 relative">
      {/* Global Members Panel */}
      <GlobalMembersPanel
        isPanelOpen={isPanelOpen}
        setIsPanelOpen={setIsPanelOpen}
      />

      {/* Main Content */}
      <div className={`transition-all duration-300 ease-in-out ${isPanelOpen ? 'mr-[40%]' : 'mr-0'}`}>
        <div className="max-w-7xl mx-auto p-3 sm:p-4 md:p-6 lg:p-8">
          {/* Language Switcher */}
          <div className="mb-4 sm:mb-6">
            <LanguageSwitcher />
          </div>

          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <Link
              href="/kraijai/app"
              className="inline-flex items-center gap-2 text-[#829aff] hover:text-[#6b7cff] transition-colors font-mono mb-4 sm:mb-6 text-sm sm:text-base"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              {t('back')}
            </Link>
            
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6">
              <div className="flex-1">
                                            <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
              <div className="flex items-center gap-4 sm:gap-6">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-mono">{t('groupBills')}</h1>
                <button
                  onClick={openMemberSelectionModal}
                  className="w-full sm:w-auto bg-[#829aff] text-white px-4 sm:px-6 py-3 sm:py-3 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold flex items-center justify-center gap-2 text-sm sm:text-base min-h-[44px]"
                >
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                  {t('createGroupBill')}
                </button>
              </div>
              {/* <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 font-mono">
                Manage multiple bills in organized groups
              </p> */}
            </div>
              </div>
            </div>
          </div>

          {/* Group Bills List */}
          {loading ? (
            <div className="text-center py-8 sm:py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">{t('loading')}</p>
            </div>
          ) : groupBills.length === 0 ? (
            <div className="text-center py-8 sm:py-12">
              <div className="bg-white/80 dark:bg-gray-800 p-6 sm:p-8 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-md mx-auto">
                <Users className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg sm:text-xl font-bold mb-2 sm:mb-3">{t('noGroupBillsFound')}</h3>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 mb-6">{t('noGroupBillsDescription')}</p>
                <button
                  onClick={openMemberSelectionModal}
                  className="w-full sm:w-auto bg-[#829aff] text-white px-6 py-3 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold text-sm sm:text-base min-h-[44px]"
                >
                  {t('createFirstGroupBill')}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
              {groupBills.map((groupBill) => (
                <div
                  key={groupBill.id}
                  className="bg-white/80 dark:bg-gray-800 p-4 md:p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all"
                >
                  <div className="flex items-start justify-between mb-3 md:mb-4">
                    <h3 className="text-lg md:text-xl font-bold font-mono flex-1 pr-2">{groupBill.name}</h3>
                    <div className="flex gap-1 md:gap-2 flex-shrink-0">
                      <button
                        onClick={() => openEditModal(groupBill)}
                        className="p-2 md:p-2.5 text-gray-600 hover:text-[#829aff] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                        title={t('editGroupBill')}
                      >
                        <Edit className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                      <button
                        onClick={() => openDeleteModal(groupBill)}
                        className="p-2 md:p-2.5 text-gray-600 hover:text-red-500 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                        title={t('deleteGroupBill')}
                      >
                        <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                    </div>
                  </div>

                  {groupBill.description && (
                    <p className="text-gray-600 dark:text-gray-300 mb-3 md:mb-4 text-sm leading-relaxed">
                      {groupBill.description}
                    </p>
                  )}

                  <div className="flex items-center gap-2 text-xs md:text-sm text-gray-500 mb-3 md:mb-4">
                    <Calendar className="w-3 h-3 md:w-4 md:h-4 flex-shrink-0" />
                    <span className="truncate">{formatDate(groupBill.created_at)}</span>
                  </div>

                  {/* Group Bill Stats */}
                  {(() => {
                    const detailedBill = detailedGroupBills.find(db => db?.id === groupBill.id);
                    if (detailedBill) {
                      const stats = calculateGroupBillStats(detailedBill);
                      return (
                        <div className="grid grid-cols-2 gap-3 md:gap-4 mb-4 p-3 bg-[#FBFFE9] dark:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600">
                          <div className="text-center">
                            <div className="text-base md:text-lg font-bold text-[#829aff]">{stats.totalBills}</div>
                            <div className="text-xs text-gray-600 dark:text-gray-300">{t('totalBills')}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-base md:text-lg font-bold text-green-500">{formatNumber(stats.totalAmount)}</div>
                            <div className="text-xs text-gray-600 dark:text-gray-300">{t('totalAmount')}</div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  <div className="flex flex-col md:flex-row gap-2">
                    <Link
                      href={`/kraijai/group-bill/${groupBill.id}`}
                      className="flex-1 bg-[#829aff] text-white px-4 py-3 md:py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono text-center font-bold text-sm min-h-[44px] flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      <span className="truncate">{t('groupBillDetails')}</span>
                    </Link>
                    <Link
                      href={`/kraijai/app?group=${groupBill.id}`}
                      className="flex-1 bg-green-500 text-white px-4 py-3 md:py-2 rounded border-2 border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all font-mono text-center font-bold text-sm min-h-[44px] flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="truncate">{t('addBillToGroup')}</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

        {/* Member Selection Modal */}
        {showMemberSelectionModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 md:p-4 z-50">
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-4 md:p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl md:text-2xl font-bold mb-4">Select Members for Group Bill</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-bold mb-2">Search Members</label>
                <input
                  type="text"
                  value={memberSearchTerm}
                  onChange={(e) => setMemberSearchTerm(e.target.value)}
                  placeholder="Search by name or PromptPay..."
                  className="w-full p-3 border-2 border-black dark:border-white rounded bg-white/80 dark:bg-gray-800 font-mono text-sm md:text-base"
                />
              </div>

              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sm">Available Members</h3>
                  <span className="text-sm text-gray-600">
                    {selectedMembers.length} selected
                  </span>
                </div>
                
                <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded p-3">
                  {loadingMembers ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#829aff] mx-auto mb-2"></div>
                      <span className="text-sm text-gray-600">Loading members...</span>
                    </div>
                  ) : filteredMembers.length === 0 ? (
                    <div className="text-center py-4 text-sm text-gray-500">
                      {memberSearchTerm ? 'No members found' : 'No global members available'}
                    </div>
                  ) : (
                    filteredMembers.map((member) => (
                      <div
                        key={member.id}
                        onClick={() => handleMemberSelection(member.id)}
                        className={`flex items-center justify-between p-3 rounded border cursor-pointer transition-all ${
                          selectedMembers.includes(member.id)
                            ? 'bg-[#829aff] text-white border-[#829aff]'
                            : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
                        }`}
                      >
                        <div className="flex-1">
                          <div className="font-bold text-sm">{member.name}</div>
                          <div className="text-xs opacity-75">
                            {member.promptpay || 'No PromptPay'}
                          </div>
                        </div>
                        <div className="ml-3">
                          {selectedMembers.includes(member.id) ? (
                            <Check className="w-5 h-5" />
                          ) : (
                            <div className="w-5 h-5 border-2 border-gray-400 rounded"></div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-2 justify-end">
                <button
                  onClick={() => setShowMemberSelectionModal(false)}
                  className="w-full md:w-auto bg-gray-500 text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleProceedToCreateGroupBill}
                  className="w-full md:w-auto bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  Continue to Create Group Bill
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 md:p-4 z-50">
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-4 md:p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl md:text-2xl font-bold mb-4">{t('createGroupBill')}</h2>
              
              {/* Show selected members if any */}
              {selectedMembers.length > 0 && (
                <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-4 h-4 text-green-600" />
                    <span className="font-bold text-sm text-green-800 dark:text-green-200">
                      {selectedMembers.length} member{selectedMembers.length !== 1 ? 's' : ''} selected
                    </span>
                  </div>
                  <div className="text-xs text-green-700 dark:text-green-300">
                    These members will be automatically added to your group bill
                  </div>
                </div>
              )}
              
              <div className="mb-4">
                <label className="block text-sm font-bold mb-2">{t('groupBillName')}</label>
                <input
                  type="text"
                  value={groupBillName}
                  onChange={(e) => setGroupBillName(e.target.value)}
                  placeholder={t('groupBillNamePlaceholder')}
                  className="w-full p-3 border-2 border-black dark:border-white rounded bg-white/80 dark:bg-gray-800 font-mono text-sm md:text-base"
                />
                {nameError && <p className="text-red-500 text-sm mt-1">{nameError}</p>}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-bold mb-2">{t('groupBillDescription')}</label>
                <textarea
                  value={groupBillDescription}
                  onChange={(e) => setGroupBillDescription(e.target.value)}
                  placeholder={t('groupBillDescriptionPlaceholder')}
                  rows={3}
                  className="w-full p-3 border-2 border-black dark:border-white rounded bg-white/80 dark:bg-gray-800 font-mono resize-none text-sm md:text-base"
                />
              </div>

              <div className="flex flex-col md:flex-row gap-2 justify-end">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="w-full md:w-auto bg-gray-500 text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleCreateGroupBill}
                  className="w-full md:w-auto bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  {t('createGroupBill')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && selectedGroupBill && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 md:p-4 z-50">
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-4 md:p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl md:text-2xl font-bold mb-4">{t('editGroupBill')}</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-bold mb-2">{t('groupBillName')}</label>
                <input
                  type="text"
                  value={groupBillName}
                  onChange={(e) => setGroupBillName(e.target.value)}
                  placeholder={t('groupBillNamePlaceholder')}
                  className="w-full p-3 border-2 border-black dark:border-white rounded bg-white/80 dark:bg-gray-800 font-mono text-sm md:text-base"
                />
                {nameError && <p className="text-red-500 text-sm mt-1">{nameError}</p>}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-bold mb-2">{t('groupBillDescription')}</label>
                <textarea
                  value={groupBillDescription}
                  onChange={(e) => setGroupBillDescription(e.target.value)}
                  placeholder={t('groupBillDescriptionPlaceholder')}
                  rows={3}
                  className="w-full p-3 border-2 border-black dark:border-white rounded bg-white/80 dark:bg-gray-800 font-mono resize-none text-sm md:text-base"
                />
              </div>

              <div className="flex flex-col md:flex-row gap-2 justify-end">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="w-full md:w-auto bg-gray-500 text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleEditGroupBill}
                  className="w-full md:w-auto bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  {t('save')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Modal */}
        {showDeleteModal && selectedGroupBill && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 md:p-4 z-50">
            <div className="bg-white/80 dark:bg-[#FBFFE9] p-4 md:p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl md:text-2xl font-bold mb-4 text-red-600">{t('deleteGroupBill')}</h2>
              <p className="mb-4 text-sm md:text-base">{t('deleteGroupBillConfirm')}</p>
              <div className="flex flex-col md:flex-row gap-2 justify-end">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="w-full md:w-auto bg-gray-500 text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleDeleteGroupBill}
                  className="w-full md:w-auto bg-red-500 text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px]"
                >
                  {t('deleteGroupBill')}
                </button>
              </div>
            </div>
          </div>
        )}


        </div>
      </div>
    </div>
  );
}
