import React from 'react';
import { Person } from '../hooks/useBillManagement';

interface PeopleTabProps {
  people: Person[];
  newName: string;
  setNewName: (name: string) => void;
  newPromptpay: string;
  setNewPromptpay: (promptpay: string) => void;
  nameError: string;
  setNameError: (error: string) => void;
  handleAddPerson: () => void;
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
  return (
    <div className="mb-6 space-y-4" id="bill-user-form">
      <div className="flex flex-col gap-4 bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setNameError('');
            }}
            placeholder="Name"
            className={`w-full border-2 ${nameError ? 'border-[#BE5103]' : 'border-black dark:border-white'} p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20`}
          />
          <input
            type="text"
            value={newPromptpay}
            onChange={(e) => setNewPromptpay(e.target.value)}
            placeholder="Promptpay (optional)"
            className="w-full border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
          />
          <button
            onClick={handleAddPerson}
            className="bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out whitespace-nowrap"
          >
            Add Person
          </button>
        </div>
        {nameError && (
          <div className="bg-[#BE5103] text-sm font-bold bg-white/50 dark:bg-gray-700 p-3 rounded-lg border-2 border-red-500">
            {nameError}
          </div>
        )}
      </div>

      <div className="space-y-3">
        {people.map((person, index) => (
          <div key={index} className="flex justify-between items-center bg-white/80 dark:bg-[#FBFFE9] p-4 rounded-lg border-2 border-black dark:border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
            <span className="font-bold">
              {person.name}
              {person.promptpay && <span className="text-sm font-normal ml-2">({person.promptpay})</span>}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => handleEditPerson(index)}
                className="bg-[#829aff] text-white px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                Edit
              </button>
              <button
                onClick={() => handleRemovePerson(index)}
                className="bg-red-500 text-white px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-yellow-100/80 dark:bg-yellow-900/80 p-6 rounded-lg border-2 border-black dark:border-white dark:text-white">
        <h3 className="font-bold mb-3">📝 How to use:</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Add all people who are splitting the bill</li>
          <li>Each person&apos;s name must be unique</li>
          <li>You can add an optional Promptpay number for each person to make money transfers easier</li>
          <li>Click &quot;Edit&quot; to modify a person&apos;s name or Promptpay number</li>
          <li>You can remove people if they haven&apos;t been added to any orders</li>
          <li>Use &quot;Create New Bill&quot; to start a fresh bill session</li>
          <li>Your bill data is automatically saved as you make changes</li>
        </ol>
      </div>

      {/* Edit Person Modal */}
      {editingPerson && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4">Edit Person</h2>
            
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={editPersonName}
                  onChange={(e) => {
                    setEditPersonName(e.target.value);
                    setEditPersonNameError('');
                  }}
                  placeholder="Name"
                  className={`w-full border-2 ${editPersonNameError ? 'border-red-500' : 'border-black dark:border-white'} p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20`}
                />
                {editPersonNameError && (
                  <div className="bg-[#BE5103] text-sm mt-1">{editPersonNameError}</div>
                )}
              </div>

              <div>
                <input
                  type="text"
                  value={editPersonPromptpay}
                  onChange={(e) => setEditPersonPromptpay(e.target.value)}
                  placeholder="Promptpay (optional)"
                  className="w-full border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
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
                  Cancel
                </button>
                <button
                  onClick={handleSavePersonEdit}
                  disabled={!editPersonName}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 