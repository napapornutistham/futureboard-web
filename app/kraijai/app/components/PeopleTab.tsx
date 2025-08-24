import React, { useState, useEffect } from 'react';
import { Person } from '../hooks/useBillManagement';
import { useLanguage } from '@/lib/LanguageContext';
import { getGlobalMembers, GlobalMember } from '@/app/service/globalMember.service';
import { Users, UserPlus, Search } from 'lucide-react';

interface PeopleTabProps {
  people: Person[];
  newName: string;
  setNewName: (name: string) => void;
  newPromptpay: string;
  setNewPromptpay: (promptpay: string) => void;
  nameError: string;
  setNameError: (error: string) => void;
  handleAddPerson: () => void;
  handleAddPersonFromGlobal: (name: string, promptpay?: string) => void;
  handleRemovePerson: (index: number) => void;
  handleEditPerson: (index: number) => void;
  editingPerson: {
    index: number;
    name: string;
    promptpay?: string;
  } | null;
  editPersonName: string;
  setEditPersonName: (name: string) => void;
  editPersonPromptpay: string;
  setEditPersonPromptpay: (promptpay: string) => void;
  editPersonNameError: string;
  setEditPersonNameError: (error: string) => void;
  handleSavePersonEdit: () => void;
  setEditingPerson: (person: any) => void;
}

export const PeopleTab: React.FC<PeopleTabProps> = ({
  people,
  newName,
  setNewName,
  newPromptpay,
  setNewPromptpay,
  nameError,
  setNameError,
  handleAddPerson,
  handleAddPersonFromGlobal,
  handleRemovePerson,
  handleEditPerson,
  editingPerson,
  editPersonName,
  setEditPersonName,
  editPersonPromptpay,
  setEditPersonPromptpay,
  editPersonNameError,
  setEditPersonNameError,
  handleSavePersonEdit,
  setEditingPerson,
}) => {
  const { t } = useLanguage();
  const [globalMembers, setGlobalMembers] = useState<GlobalMember[]>([]);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
  const [showGlobalMembers, setShowGlobalMembers] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Load global members
  useEffect(() => {
    const loadGlobalMembers = async () => {
      try {
        setLoadingMembers(true);
        const members = await getGlobalMembers();
        setGlobalMembers(members);
      } catch (error) {
        console.error('Error loading global members:', error);
      } finally {
        setLoadingMembers(false);
      }
    };

    if (showGlobalMembers) {
      loadGlobalMembers();
    }
  }, [showGlobalMembers]);

  // Filter global members based on search term
  const filteredMembers = globalMembers.filter(member =>
    member.name.toLowerCase().includes(memberSearchTerm.toLowerCase()) ||
    (member.promptpay && member.promptpay.includes(memberSearchTerm))
  );

  // Filter out members that are already added to the current bill
  const availableMembers = filteredMembers.filter(member =>
    !people.some(person => person.name.toLowerCase() === member.name.toLowerCase())
  );

  const handleSelectGlobalMember = (member: GlobalMember) => {
    handleAddPersonFromGlobal(member.name, member.promptpay || undefined);
    setMemberSearchTerm('');
  };

  return (
    <div className="mb-6 space-y-6" id="bill-user-form">
      {/* Global Members Selection Section */}
      <div className="bg-white/90 dark:bg-gray-800/90 p-6 rounded-lg border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold font-mono flex items-center gap-2 text-black dark:text-white">
            <Users className="w-5 h-5" />
            Select from Global Members
          </h3>
          <button
            onClick={() => setShowGlobalMembers(!showGlobalMembers)}
            className="bg-[#829aff] text-white px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
          >
            {showGlobalMembers ? 'Hide' : 'Show Members'}
          </button>
        </div>

        {showGlobalMembers && (
          <div className="space-y-4">
            {/* Search Members */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-gray-400" />
              <input
                type="text"
                placeholder="Search members..."
                value={memberSearchTerm}
                onChange={(e) => setMemberSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border-2 border-black dark:border-gray-300 rounded-lg bg-white/80 dark:bg-gray-700/80 font-mono text-black dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400/20"
              />
            </div>

            {/* Members List */}
            <div className="max-h-48 overflow-y-auto space-y-2">
              {loadingMembers ? (
                <div className="text-center py-6 text-gray-600 dark:text-gray-300">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#829aff] mx-auto"></div>
                  <p className="mt-2 text-sm font-mono">{t('loading') || 'Loading...'}</p>
                </div>
              ) : availableMembers.length === 0 ? (
                <div className="text-center py-6 text-gray-600 dark:text-gray-300">
                  <p className="text-sm font-mono">
                    {memberSearchTerm 
                      ? 'No members found' 
                      : 'No available members to add'
                    }
                  </p>
                </div>
              ) : (
                availableMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                    onClick={() => handleSelectGlobalMember(member)}
                  >
                    <div className="flex-1">
                      <div className="font-bold text-sm text-black dark:text-white">{member.name}</div>
                      <div className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                        {member.promptpay || 'No PromptPay'}
                      </div>
                    </div>
                    <UserPlus className="w-4 h-4 text-[#829aff]" />
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Manual Add Person Section */}
      <div className="bg-white/90 dark:bg-gray-800/90 p-6 rounded-lg border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
        <h3 className="text-lg font-bold font-mono mb-4 flex items-center gap-2 text-black dark:text-white">
          <UserPlus className="w-5 h-5" />
          Add Person Manually
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setNameError('');
            }}
            placeholder={t('name')}
            className={`w-full border-2 ${nameError ? 'border-red-500' : 'border-black dark:border-gray-300'} p-3 rounded-lg bg-white/80 dark:bg-gray-700/80 font-mono text-black dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400/20`}
          />
          <input
            type="text"
            value={newPromptpay}
            onChange={(e) => setNewPromptpay(e.target.value)}
            placeholder={t('promptpayOptional')}
            className="w-full border-2 border-black dark:border-gray-300 p-3 rounded-lg bg-white/80 dark:bg-gray-700/80 font-mono text-black dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400/20"
          />
          <button
            onClick={handleAddPerson}
            className="bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out whitespace-nowrap"
          >
            {t('addPerson')}
          </button>
        </div>
        {nameError && (
          <div className="bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 text-sm font-bold p-3 rounded-lg border-2 border-red-500 mt-3">
            {nameError}
          </div>
        )}
      </div>

      {/* Current People List */}
      {people.length > 0 && (
        <div className="bg-white/90 dark:bg-gray-800/90 p-6 rounded-lg border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
          <h3 className="text-lg font-bold font-mono mb-4 text-black dark:text-white">
            Current People ({people.length})
          </h3>
          <div className="space-y-3">
            {people.map((person, index) => (
              <div key={index} className="flex justify-between items-center bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                <div className="flex-1">
                  <span className="font-bold text-black dark:text-white">
                    {person.name}
                  </span>
                  {person.promptpay && (
                    <span className="text-sm font-normal ml-2 text-gray-600 dark:text-gray-300">
                      ({person.promptpay})
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditPerson(index)}
                    className="bg-[#829aff] text-white px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                  >
                    {t('edit')}
                  </button>
                  <button
                    onClick={() => handleRemovePerson(index)}
                    className="bg-red-500 text-white px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                  >
                    {t('delete')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Usage Instructions */}
      <div className="bg-amber-50 dark:bg-amber-900/30 p-6 rounded-lg border-2 border-black dark:border-gray-300 text-black dark:text-white">
        <h3 className="font-bold mb-3 text-lg">{t('usageInstructions')}</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm font-mono">
          <li>{t('usageStep1')}</li>
          <li>{t('usageStep2')}</li>
          <li>{t('usageStep3')}</li>
          <li>{t('usageStep4')}</li>
          <li>{t('usageStep5')}</li>
          <li>{t('usageStep6')}</li>
          <li>{t('usageStep7')}</li>
        </ol>
      </div>

      {/* Edit Person Modal */}
      {editingPerson && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/95 dark:bg-gray-800/95 p-6 rounded-lg border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4 text-black dark:text-white">{t('editData')}</h2>
            
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={editPersonName}
                  onChange={(e) => {
                    setEditPersonName(e.target.value);
                    setEditPersonNameError('');
                  }}
                  placeholder={t('name')}
                  className={`w-full border-2 ${editPersonNameError ? 'border-red-500' : 'border-black dark:border-gray-300'} p-3 rounded-lg bg-white/80 dark:bg-gray-700/80 font-mono text-black dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400/20`}
                />
                {editPersonNameError && (
                  <div className="bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 text-sm mt-2 p-2 rounded border border-red-500">
                    {editPersonNameError}
                  </div>
                )}
              </div>

              <div>
                <input
                  type="text"
                  value={editPersonPromptpay}
                  onChange={(e) => setEditPersonPromptpay(e.target.value)}
                  placeholder={t('promptpayOptional')}
                  className="w-full border-2 border-black dark:border-gray-300 p-3 rounded-lg bg-white/80 dark:bg-gray-700/80 font-mono text-black dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400/20"
                />
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setEditingPerson(null);
                    setEditPersonName('');
                    setEditPersonPromptpay('');
                    setEditPersonNameError('');
                  }}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleSavePersonEdit}
                  disabled={!editPersonName}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none"
                >
                  {t('save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 