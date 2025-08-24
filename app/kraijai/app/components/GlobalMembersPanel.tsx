"use client";

import { useState, useEffect } from 'react';
import { Search, UserPlus, Edit, Trash2, PanelRightClose, PanelRightOpen, Users, FileText, Receipt, UserPlus as AddPeople } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { GlobalMember, getGlobalMembers, createGlobalMember, updateGlobalMember, deleteGlobalMember } from '@/app/service/globalMember.service';

// Member interface (keeping for backward compatibility)
interface Member {
  id: string;
  name: string;
  promptpay: string;
  created_at: string;
  updated_at: string;
}

interface GlobalMembersPanelProps {
  isPanelOpen: boolean;
  setIsPanelOpen: (open: boolean) => void;
  onMemberSelect?: (member: Member) => void;
  showAddButton?: boolean;
}

export function GlobalMembersPanel({ 
  isPanelOpen, 
  setIsPanelOpen, 
  onMemberSelect,
  showAddButton = true 
}: GlobalMembersPanelProps) {
  const [members, setMembers] = useState<GlobalMember[]>([]);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<GlobalMember | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberPromptpay, setMemberPromptpay] = useState('');
  const [memberNameError, setMemberNameError] = useState('');
  const [memberPromptpayError, setMemberPromptpayError] = useState('');
  const [loading, setLoading] = useState(false);

  // Load members on component mount
  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const globalMembers = await getGlobalMembers();
      setMembers(globalMembers);
    } catch (error) {
      console.error('Error loading members:', error);
      toast.error('Error loading members');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async () => {
    setMemberNameError('');
    setMemberPromptpayError('');
    
    if (!memberName.trim()) {
      setMemberNameError('Name is required');
      return;
    }

    try {
      setLoading(true);
      const newMember = await createGlobalMember(
        memberName.trim(),
        memberPromptpay.trim() || undefined
      );
      
      setMembers(prev => [newMember, ...prev]);
      setShowMemberModal(false);
      setMemberName('');
      setMemberPromptpay('');
      setEditingMember(null);
      toast.success('Member added successfully');
    } catch (error) {
      console.error('Error adding member:', error);
      toast.error('Error adding member');
    } finally {
      setLoading(false);
    }
  };

  const handleEditMember = async () => {
    if (!editingMember) return;
    
    setMemberNameError('');
    setMemberPromptpayError('');
    
    if (!memberName.trim()) {
      setMemberNameError('Name is required');
      return;
    }

    try {
      setLoading(true);
      const updatedMember = await updateGlobalMember(
        editingMember.id,
        memberName.trim(),
        memberPromptpay.trim() || undefined
      );
      
      setMembers(prev => prev.map(member => 
        member.id === editingMember.id ? updatedMember : member
      ));
      setShowMemberModal(false);
      setMemberName('');
      setMemberPromptpay('');
      setEditingMember(null);
      toast.success('Member updated successfully');
    } catch (error) {
      console.error('Error updating member:', error);
      toast.error('Error updating member');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    try {
      setLoading(true);
      await deleteGlobalMember(memberId);
      setMembers(prev => prev.filter(member => member.id !== memberId));
      toast.success('Member deleted successfully');
    } catch (error) {
      console.error('Error deleting member:', error);
      toast.error('Error deleting member');
    } finally {
      setLoading(false);
    }
  };

  const openMemberModal = (member?: GlobalMember) => {
    if (member) {
      setEditingMember(member);
      setMemberName(member.name);
      setMemberPromptpay(member.promptpay || '');
    } else {
      setEditingMember(null);
      setMemberName('');
      setMemberPromptpay('');
    }
    setMemberNameError('');
    setMemberPromptpayError('');
    setShowMemberModal(true);
    
    // Focus on name input after modal opens
    setTimeout(() => {
      const nameInput = document.getElementById('member-name-input');
      if (nameInput) {
        nameInput.focus();
      }
    }, 100);
  };

  const handleMemberClick = (member: GlobalMember) => {
    if (onMemberSelect) {
      // Convert GlobalMember to Member for backward compatibility
      const memberForSelect: Member = {
        id: member.id,
        name: member.name,
        promptpay: member.promptpay || '',
        created_at: member.created_at,
        updated_at: member.updated_at
      };
      onMemberSelect(memberForSelect);
    }
  };

  const filteredMembers = members.filter(member =>
    member.name.toLowerCase().includes(memberSearchTerm.toLowerCase()) ||
    (member.promptpay && member.promptpay.includes(memberSearchTerm))
  );

  return (
    <>
      {/* Slide Panel Toggle Button */}
      <button
        onClick={() => setIsPanelOpen(!isPanelOpen)}
        className={`fixed top-4 z-40 bg-[#829aff] text-white p-3 rounded-l-lg border-2 border-r-0 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold min-h-[44px] min-w-[44px] flex items-center justify-center ${isPanelOpen ? 'right-[40%]' : 'right-0'}`}
        title={isPanelOpen ? 'Close Panel' : 'Open Panel'}
      >
        {isPanelOpen ? (
          <PanelRightClose className="w-5 h-5" />
        ) : (
          <AddPeople className="w-5 h-5" />
        )}
      </button>

      {/* Navigation Links under toggle button */}
      <div className={`fixed top-20 z-40 flex flex-col gap-2 transition-all duration-300 ease-in-out ${isPanelOpen ? 'right-[40%]' : 'right-0'}`}>
        <Link
          href="/kraijai/list"
          className="bg-white dark:bg-gray-800 text-black dark:text-white p-2 rounded-l-lg border-2 border-r-0 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all font-mono font-bold min-h-[44px] min-w-[44px] flex items-center justify-center"
          title="My Bills"
        >
          <FileText className="w-5 h-5" />
        </Link>
        
        <Link
          href="/kraijai/group-bill"
          className="bg-green-500 text-white p-2 rounded-l-lg border-2 border-r-0 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono font-bold min-h-[44px] min-w-[44px] flex items-center justify-center"
          title="Group Bills"
        >
             <svg
            className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"
              />
            </svg>
        </Link>
      </div>

      {/* Slide Panel */}
      <div className={`fixed top-0 right-0 h-full w-2/5 bg-white/95 dark:bg-gray-800/95 border-l-2 border-black dark:border-white shadow-[-4px_0px_0px_0px_black] dark:shadow-[-4px_0px_0px_0px_white] z-30 transition-transform duration-300 ease-in-out transform ${isPanelOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="h-full flex flex-col">
          {/* Header - Fixed */}
          <div className="p-4 border-b-2 border-black dark:border-white bg-white/95 dark:bg-gray-800/95">
            <h3 className="text-lg font-bold font-mono mb-4">
              Global Members
            </h3>
            
            {/* Global Members Section Header */}
            <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded-lg border border-gray-300 dark:border-gray-600">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-sm">Members</h4>
                {showAddButton && (
                  <button
                    onClick={() => openMemberModal()}
                    disabled={loading}
                    className="bg-[#829aff] text-white p-1.5 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[3px_3px_0px_0px_black] transition-all text-xs font-bold min-h-[32px] min-w-[32px] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Add Member"
                  >
                    <UserPlus className="w-3 h-3" />
                  </button>
                )}
              </div>
              
              {/* Search Members - Sticky */}
              <div className="relative mb-3">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search members..."
                  value={memberSearchTerm}
                  onChange={(e) => setMemberSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-600"
                />
              </div>
            </div>
          </div>
          
          {/* Scrollable Members List */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-2">
              {loading ? (
                <div className="text-xs text-gray-500 italic text-center py-2">
                  Loading...
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="text-xs text-gray-500 italic text-center py-2">
                  {memberSearchTerm ? 'No members found' : 'No members yet'}
                </div>
              ) : (
                filteredMembers.map((member) => (
                  <div 
                    key={member.id} 
                    className={`bg-white dark:bg-gray-600 p-2 rounded border border-gray-200 dark:border-gray-500 ${onMemberSelect ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-500' : ''}`}
                    onClick={() => handleMemberClick(member)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-xs truncate">{member.name}</div>
                        <div className="text-xs text-gray-500 truncate">{member.promptpay || 'No PromptPay'}</div>
                      </div>
                      <div className="flex gap-1 ml-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openMemberModal(member);
                          }}
                          disabled={loading}
                          className="p-1 text-gray-600 hover:text-[#829aff] transition-colors min-w-[24px] min-h-[24px] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Member"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteMember(member.id);
                          }}
                          disabled={loading}
                          className="p-1 text-gray-600 hover:text-red-500 transition-colors min-w-[24px] min-h-[24px] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Member"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Member Modal */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 md:p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-4 md:p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl md:text-2xl font-bold mb-4">
              {editingMember ? 'Edit Member' : 'Add Member'}
            </h2>
            
            <div className="mb-4">
              <label className="block text-sm font-bold mb-2">Name</label>
              <input
                id="member-name-input"
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Enter member name"
                className="w-full p-3 border-2 border-black dark:border-white rounded bg-white/80 dark:bg-gray-800 font-mono text-sm md:text-base"
              />
              {memberNameError && <p className="text-red-500 text-sm mt-1">{memberNameError}</p>}
            </div>

            <div className="mb-6">
              <label className="block text-sm font-bold mb-2">PromptPay</label>
              <input
                type="text"
                value={memberPromptpay}
                onChange={(e) => setMemberPromptpay(e.target.value)}
                placeholder="Enter PromptPay number"
                className="w-full p-3 border-2 border-black dark:border-white rounded bg-white/80 dark:bg-gray-800 font-mono text-sm md:text-base"
              />
              {memberPromptpayError && <p className="text-red-500 text-sm mt-1">{memberPromptpayError}</p>}
            </div>

            <div className="flex flex-col md:flex-row gap-2 justify-end">
              <button
                onClick={() => setShowMemberModal(false)}
                disabled={loading}
                className="w-full md:w-auto bg-gray-500 text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={editingMember ? handleEditMember : handleAddMember}
                disabled={loading}
                className="w-full md:w-auto bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all text-sm min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing...' : editingMember ? 'Update Member' : 'Add Member'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
} 