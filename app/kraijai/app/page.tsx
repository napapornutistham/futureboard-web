"use client";

import { useState, useCallback, useEffect, Suspense, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { useUserStore } from '../../store/user.store';
import { useRouter } from 'next/navigation';
import { useBillStore } from '@/app/store/bill.store';
import Link from 'next/link';
import { useLanguage, LanguageSwitcher } from '@/lib/LanguageContext';

// Import custom hooks
import { useBillManagement } from './hooks/useBillManagement';
import { useBillInitialization } from './hooks/useBillInitialization';

// Import components
import { PeopleTab } from './components/PeopleTab';
import { OrdersTab } from './components/OrdersTab';
import { GlobalMembersPanel } from './components/GlobalMembersPanel';

// Import utilities
import { isBillEmpty } from './utils/billUtils';
import { UploadService } from '../../service/upload.service';

// Loading component for Suspense fallback
function AppLoading() {
  const { t } = useLanguage();
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-300">{t('loading')}</p>
      </div>
    </div>
  );
}

// Create a separate component that uses useSearchParams
function AppContent() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('users');
  const [showCopied, setShowCopied] = useState(false);
  const [showSaveConfirmModal, setShowSaveConfirmModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const router = useRouter();
  const user = useUserStore((state) => state.user);
  const { clearBillId } = useBillStore();

  // Upload functionality refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Use bill management hook first to get the setter functions
  const {
    // State
    people,
    setPeople,
    orders,
    setOrders,
    paymentInfo,
    setPaymentInfo,
    newName,
    setNewName,
    newPromptpay,
    setNewPromptpay,
    newOrder,
    setNewOrder,
    newOrderValue,
    setNewOrderValue,
    selectedPeople,
    setSelectedPeople,
    selectedPayer,
    setSelectedPayer,
    nameError,
    setNameError,
    
    // Editing states
    editingOrder,
    setEditingOrder,
    editOrderName,
    setEditOrderName,
    editOrderValue,
    setEditOrderValue,
    editSelectedPeople,
    setEditSelectedPeople,
    editSelectedPayer,
    setEditSelectedPayer,
    editNameError,
    setEditNameError,
    editingPerson,
    setEditingPerson,
    editPersonName,
    setEditPersonName,
    editPersonPromptpay,
    setEditPersonPromptpay,
    editPersonNameError,
    setEditPersonNameError,

    // Handlers
    handleAddPerson,
    handleRemovePerson,
    handleAddOrder,
    handleRemoveOrder,
    togglePersonSelection,
    handleToggleAllPeople,
    handleEditOrder,
    handleSaveEdit,
    handleEditPerson,
    handleSavePersonEdit,
    handleSubmitBill,
    handleSave,
    resetForm,
    populateFromBillImage,
    vatEnabled,
    setVatEnabled,
    vatPercent,
    setVatPercent,
    vatCalculationType,
    setVatCalculationType,
    vatFixedAmount,
    setVatFixedAmount,
    serviceChargeEnabled,
    setServiceChargeEnabled,
    serviceChargePercent,
    setServiceChargePercent,
    serviceChargeCalculationType,
    setServiceChargeCalculationType,
    serviceChargeFixedAmount,
    setServiceChargeFixedAmount,
  } = useBillManagement();

  // Use initialization hook with the setter functions
  const {
    liffReady,
    isInitialized,
    currentBillId,
    setCurrentBillId,
    isCurrentBillEmpty,
    setIsCurrentBillEmpty,
    isCreatingNewBill,
    isSaving,
    setIsSaving,
    isSaveEnabled,
    setIsSaveEnabled,
    handleCreateNewBill,
    handleDeleteBill,
    handleEditBill,
  } = useBillInitialization(
    setPeople,
    setOrders,
    setPaymentInfo,
    setVatEnabled,
    setVatPercent,
    setVatCalculationType,
    setVatFixedAmount,
    setServiceChargeEnabled,
    setServiceChargePercent,
    setServiceChargeCalculationType,
    setServiceChargeFixedAmount
  );

  // Track if current bill is empty
  useEffect(() => {
    if (currentBillId) {
      setIsCurrentBillEmpty(isBillEmpty(people, orders));
    }
  }, [people, orders, currentBillId, setIsCurrentBillEmpty]);

  // Auto-save effect
  useEffect(() => {
    const updateBillData = async () => {
      if (!currentBillId || (people.length === 0 && orders.length === 0)) return;

      try {
        await handleSave(currentBillId);
      } catch (error) {
        // If save fails, disable auto-save
        setIsSaveEnabled(false);
        if (user?.userId) clearBillId(user.userId);
      }
    };

    // Debounce the update operation
    const timeoutId = setTimeout(updateBillData, 1000);
    return () => clearTimeout(timeoutId);
  }, [people, orders, paymentInfo, currentBillId, handleSave, user?.userId, clearBillId, setIsSaveEnabled]);

  // Handle copy link
  const handleCopyLink = useCallback(async () => {
    const shareData = {
      orders,
      people: people.map(person => ({
        name: person.name,
        promptpay: person.promptpay
      })),
      payment_info: paymentInfo,
      timestamp: new Date().toISOString()
    };

    try {
      const response = await fetch('/kraijai/api/share', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(shareData),
      });
      
      const { shareId } = await response.json();
      const shareUrl = `${window.location.origin}/kraijai/share/${shareId}`;
      
      navigator.clipboard.writeText(shareUrl);
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 2000);
    } catch (error) {
      console.error('Error copying link:', error);
      toast.error(t('error'));
    }
  }, [orders, people, paymentInfo, t]);

  // Handle share
  const handleShare = useCallback(async () => {
    if (!currentBillId) {
      toast.error(t('saveBillFirst'));
      return;
    }

    try {
      const response = await fetch(`/kraijai/api/share?id=${currentBillId}`);
      if (!response.ok) {
        throw new Error('Failed to verify bill');
      }

      const shareUrl = `${window.location.origin}/kraijai/share/${currentBillId}`;
      
      window.location.href = shareUrl;
    } catch (error) {
      console.error('Error sharing bill:', error);
      toast.error(t('shareLinkError'));
    }
  }, [currentBillId, t]);

  // Handle submit bill
  const handleSubmitBillWrapper = useCallback(async () => {
    if (!currentBillId) return;
    await handleSubmitBill(currentBillId);
  }, [currentBillId, handleSubmitBill]);

  // Handle toggle save
  const handleToggleSave = useCallback(() => {
    const newSaveState = !isSaveEnabled;
    
    if (newSaveState) {
      // If enabling save, proceed directly
      setIsSaveEnabled(true);
      if (currentBillId) {
        if (user?.userId) {
          // This would need to be implemented in the bill store
          // setBillId(user.userId, currentBillId);
        }
        handleSave(currentBillId);
      }
    } else {
      // If disabling save, show confirmation
      setShowSaveConfirmModal(true);
    }
  }, [isSaveEnabled, currentBillId, user?.userId, handleSave]);

  // Handle confirm save disable
  const handleConfirmSaveDisable = useCallback(() => {
    if (user?.userId) clearBillId(user.userId);
    setIsSaveEnabled(false);
    setIsCurrentBillEmpty(true);
    setShowSaveConfirmModal(false);
  }, [user?.userId, clearBillId, setIsCurrentBillEmpty]);

  // Handle cancel save disable
  const handleCancelSaveDisable = useCallback(() => {
    setShowSaveConfirmModal(false);
  }, []);

  // Handle create new bill with reset
  const handleCreateNewBillWithReset = useCallback(async () => {
    await handleCreateNewBill();
    resetForm();
  }, [handleCreateNewBill, resetForm]);

  // Handle delete bill with reset
  const handleDeleteBillWithReset = useCallback(async () => {
    await handleDeleteBill();
    resetForm();
    setShowDeleteConfirmModal(false);
  }, [handleDeleteBill, resetForm]);

  // Handle member selection from global panel
  const handleMemberSelect = useCallback((member: any) => {
    // Add the selected member to the current bill's people
    const newPerson = {
      name: member.name,
      promptpay: member.promptpay
    };
    handleAddPerson();
    // Note: The actual person addition will be handled by the PeopleTab component
    // This is just a placeholder for now
  }, [handleAddPerson]);

  // Add timeout for loading state
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (!liffReady || !user) {
        console.warn('Loading timeout, forcing ready state');
        // Force the app to show content even if initialization is stuck
        window.location.reload();
      }
    }, 15000); // 15 second timeout

    return () => clearTimeout(timeoutId);
  }, [liffReady, user]);
  // Upload functionality handlers
  const handleTakePicture = useCallback(() => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  }, []);

  const handleUploadPicture = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  }, []);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check if user exists before proceeding
    if (!user?.userId) {
      toast.error('User not authenticated. Please refresh the page.');
      return;
    }

    // Show loading toast
    const loadingToast = toast.loading('Processing image...');

    try {
      
      // Upload the bill image
      const result = await UploadService.uploadBill(file, true, true, user.userId);
      
      // Close loading toast
      toast.dismiss(loadingToast);

      if (result.success) {
        // Populate orders from the uploaded bill image
        populateFromBillImage(result.bill, result.appendToExisting);
        toast.dismiss(loadingToast);
        toast.success('Bill uploaded successfully!');
      } else {
        toast.dismiss(loadingToast);
        toast.error('Failed to process bill image');
      }
    } catch (error) {
      console.error('Error uploading bill:', error);
      toast.dismiss(loadingToast);
      toast.error(error instanceof Error ? error.message : 'Failed to upload bill');
    } finally {
      // Clear the input
      if (event.target) {
        event.target.value = '';
      }
    }
  }, [populateFromBillImage, user?.userId]);

  if (!liffReady || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl bg-[#FBFFE9] dark:bg-gray-900 dark:text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <p>{t('loading')}</p>
          <p className="text-sm text-gray-500 mt-2">This may take a moment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFFE9] dark:bg-gray-900 text-gray-800 dark:text-gray relative">
      {/* Global Members Panel */}
      <GlobalMembersPanel
        isPanelOpen={isPanelOpen}
        setIsPanelOpen={setIsPanelOpen}
        onMemberSelect={handleMemberSelect}
      />
      
      <div className={`transition-all duration-300 ease-in-out ${isPanelOpen ? 'mr-[40%]' : 'mr-0'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl md:text-5xl font-bold mb-8 text-center dark:text-[#FBFFE9]">{t('appTitle')}</h1>

        {/* Language Switcher */}
        <LanguageSwitcher />

        <div className="flex mb-4 sm:mb-6 gap-2 sm:gap-4 justify-center">
          <button
            className={`py-1.5 sm:py-2 px-3 sm:px-6 font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out text-sm sm:text-base touch-target ${
              activeTab === 'users'
                ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
            }`}
            onClick={() => setActiveTab('users')}
          >
            {t('peopleTab')}
          </button>
          <button
            className={`py-1.5 sm:py-2 px-3 sm:px-6 font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out text-sm sm:text-base touch-target ${
              activeTab === 'orders'
                ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
            }`}
            onClick={() => setActiveTab('orders')}
          >
            {t('ordersTab')}
          </button>
        </div>

        {/* People Tab */}
        {activeTab === 'users' && (
          <PeopleTab
            people={people}
            newName={newName}
            setNewName={setNewName}
            newPromptpay={newPromptpay}
            setNewPromptpay={setNewPromptpay}
            nameError={nameError}
            setNameError={setNameError}
            handleAddPerson={handleAddPerson}
            handleRemovePerson={handleRemovePerson}
            handleEditPerson={handleEditPerson}
            editingPerson={editingPerson}
            editPersonName={editPersonName}
            setEditPersonName={setEditPersonName}
            editPersonPromptpay={editPersonPromptpay}
            setEditPersonPromptpay={setEditPersonPromptpay}
            editPersonNameError={editPersonNameError}
            setEditPersonNameError={setEditPersonNameError}
            handleSavePersonEdit={handleSavePersonEdit}
            setEditingPerson={setEditingPerson}
          />
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <OrdersTab
            people={people}
            orders={orders}
            newOrder={newOrder}
            setNewOrder={setNewOrder}
            newOrderValue={newOrderValue}
            setNewOrderValue={setNewOrderValue}
            selectedPeople={selectedPeople}
            selectedPayer={selectedPayer}
            setSelectedPayer={setSelectedPayer}
            handleAddOrder={handleAddOrder}
            handleRemoveOrder={handleRemoveOrder}
            togglePersonSelection={togglePersonSelection}
            handleToggleAllPeople={handleToggleAllPeople}
            handleEditOrder={handleEditOrder}
            editingOrder={editingOrder}
            editOrderName={editOrderName}
            setEditOrderName={setEditOrderName}
            editOrderValue={editOrderValue}
            setEditOrderValue={setEditOrderValue}
            editSelectedPeople={editSelectedPeople}
            setEditSelectedPeople={setEditSelectedPeople}
            editSelectedPayer={editSelectedPayer}
            setEditSelectedPayer={setEditSelectedPayer}
            editNameError={editNameError}
            setEditNameError={setEditNameError}
            handleSaveEdit={handleSaveEdit}
            setEditingOrder={setEditingOrder}
            handleCopyLink={handleCopyLink}
            handleShare={handleShare}
            handleSubmitBill={handleSubmitBillWrapper}
            showCopied={showCopied}
            currentBillId={currentBillId}
            vatEnabled={vatEnabled}
            setVatEnabled={setVatEnabled}
            vatPercent={vatPercent}
            setVatPercent={setVatPercent}
            vatCalculationType={vatCalculationType}
            setVatCalculationType={setVatCalculationType}
            vatFixedAmount={vatFixedAmount}
            setVatFixedAmount={setVatFixedAmount}
            serviceChargeEnabled={serviceChargeEnabled}
            setServiceChargeEnabled={setServiceChargeEnabled}
            serviceChargePercent={serviceChargePercent}
            setServiceChargePercent={setServiceChargePercent}
            serviceChargeCalculationType={serviceChargeCalculationType}
            setServiceChargeCalculationType={setServiceChargeCalculationType}
            serviceChargeFixedAmount={serviceChargeFixedAmount}
            setServiceChargeFixedAmount={setServiceChargeFixedAmount}
            handleTakePicture={handleTakePicture}
            handleUploadPicture={handleUploadPicture}
            handleFileChange={handleFileChange}
            fileInputRef={fileInputRef}
            cameraInputRef={cameraInputRef}
          />
        )}
{/* 
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:justify-end gap-2 items-stretch sm:items-center">
            <button
              onClick={handleCreateNewBillWithReset}
              disabled={isCreatingNewBill}
              className="bg-green-500 text-white px-4 sm:px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none text-sm sm:text-base"
            >
              {isCreatingNewBill ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
                  {t('creating')}
                </>
              ) : (
                <>
                  {t('createNewBill')}
                </>
              )}
            </button>
          </div>
        </div> */}

        <footer className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400 border-t-2 border-black dark:border-white pt-4">
          <p>© {new Date().getFullYear()} KraiJai. {t('allRightsReserved')}</p>
          <p className="mt-1">{t('madeWith')} <a href="/"  target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">Futureboard</a></p>
        </footer>
      </div>
      </div>

      {/* Modals */}
      {showSaveConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4 text-red-600">{t('disableSave')}</h2>
            <p className="mb-4">{t('disableSaveConfirm')}</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={handleCancelSaveDisable}
                className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleConfirmSaveDisable}
                className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                {t('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4 text-red-600">{t('deleteBill')}</h2>
            <p className="mb-4">{t('deleteBillConfirm')}</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDeleteConfirmModal(false)}
                className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleDeleteBillWithReset}
                className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                {t('deleteBill')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Main wrapper component with Suspense
export default function App() {
  return (
    <Suspense fallback={<AppLoading />}>
      <AppContent />
    </Suspense>
  );
} 