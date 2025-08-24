import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { initLiff, isLoggedIn, login, getProfile } from '../../../service/liff.service';
import { updateOrCreateUser } from '@/app/service/user.service';
import { cleanupDuplicateSessionsForUser } from '@/app/service/bill.service';
import { useUserStore } from '../../../store/user.store';
import { useBillStore } from '@/app/store/bill.store';
import { 
  cleanupOrphanedEmptyBills, 
  getDatabaseUserId, 
  verifyBillOwnership,
  findExistingEmptyBill,
  getUserBillSessions,
  checkExistingSession,
  createNewBill
} from '../utils/databaseUtils';
import { createNewBillInGroup, getGroupBillMembers } from '@/app/service/groupBill.service';
import { getGlobalMembersByIds } from '@/app/service/globalMember.service';
import { isBillEmpty } from '../utils/billUtils';
import type { UserStore } from '../../../store/user.store';

export const useBillInitialization = (
  setPeople?: (people: any[]) => void,
  setOrders?: (orders: any[]) => void,
  setPaymentInfo?: (paymentInfo: any) => void,
  setVatEnabled?: (enabled: boolean) => void,
  setVatPercent?: (percent: number) => void,
  setVatCalculationType?: (type: 'percentage' | 'fixed') => void,
  setVatFixedAmount?: (amount: number) => void,
  setServiceChargeEnabled?: (enabled: boolean) => void,
  setServiceChargePercent?: (percent: number) => void,
  setServiceChargeCalculationType?: (type: 'percentage' | 'fixed') => void,
  setServiceChargeFixedAmount?: (amount: number) => void
) => {
  const [liffReady, setLiffReady] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentBillId, setCurrentBillId] = useState<string | null>(null);
  const [isCurrentBillEmpty, setIsCurrentBillEmpty] = useState(true);
  const [isCreatingNewBill, setIsCreatingNewBill] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaveEnabled, setIsSaveEnabled] = useState(false);

  const searchParams = useSearchParams();
  const setUser = useUserStore((state: UserStore) => state.setUser);
  const user = useUserStore((state: UserStore) => state.user);
  const { setBillId, clearBillId } = useBillStore();

  // Refs to track initialization state
  const cleanupPerformedRef = useRef(false);
  const initInProgressRef = useRef(false);
  const setBillIdCalledRef = useRef(false);
  const handleNewBillInGroupCalledRef = useRef(false);
  const handleNewBillCalledRef = useRef(false);

  const initializeApp = async () => {
    if (isInitialized || initInProgressRef.current) {
      console.log('App already initialized or initialization in progress, skipping...');
      return;
    }
    
    initInProgressRef.current = true;
    console.log('Starting app initialization...');
    
    try {
      console.log('Initializing LIFF...');
      await initLiff();
      if (!isLoggedIn()) {
        console.log('User not logged in, attempting to login...');
        // Try to login directly - this will redirect to LIFF login and back to this page
        try {
          await login(); // This will redirect to LIFF login page and back
          // After redirect back, the page will reload and this function will run again
          // At that point, the user should be logged in
          return; // Exit early, let the page reload handle the rest
        } catch (loginError) {
          console.error('Login failed:', loginError);
          // If login fails, redirect to main page as fallback
          window.location.href = '/kraijai';
          return;
        }
      } else {
        // User is already logged in
        const profile = await getProfile();
        if (profile) {
          console.log('User profile loaded:', profile.userId);
          setUser(profile);
          
          // Update or create user in database
          await updateOrCreateUser(profile);
          
          // Clean up duplicate sessions for this user
          await cleanupDuplicateSessionsForUser(profile.userId);
          
          // Clean up orphaned empty bills only once per session with timeout
          if (!cleanupPerformedRef.current) {
            console.log('Cleaning up orphaned empty bills...');
            try {
              await Promise.race([
                cleanupOrphanedEmptyBills(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Cleanup timeout')), 3000))
              ]);
            } catch (cleanupError) {
              console.warn('Cleanup timed out or failed, continuing:', cleanupError);
            }
            cleanupPerformedRef.current = true;
          }
          
          // Check if there's an id parameter in the URL for editing
          const editBillId = searchParams.get('id');
          const groupBillId = searchParams.get('group');
          const billId = searchParams.get('bill');
          
          if (editBillId) {
            await handleEditBill(profile, editBillId);
          } else if (billId) {
            await handleEditBill(profile, billId);
          } else if (groupBillId && !handleNewBillInGroupCalledRef.current) {
            handleNewBillInGroupCalledRef.current = true;
            await handleNewBillInGroup(profile, groupBillId);
          } else if (!groupBillId && !handleNewBillCalledRef.current) {
            handleNewBillCalledRef.current = true;
            await handleNewBill(profile);
          }
        }
      }
      
      console.log('App initialization completed successfully');
      setLiffReady(true);
      setIsInitialized(true);
    } catch (error) {
      console.error('Error during app initialization:', error);
      toast.error('Failed to initialize app');
    } finally {
      initInProgressRef.current = false;
    }
  };

  const handleEditBill = async (profile: any, editBillId: string) => {
    console.log('Loading bill for editing:', editBillId);
    
    try {
      const userId = await getDatabaseUserId(profile.userId);
      await verifyBillOwnership(userId, editBillId);

      setCurrentBillId(editBillId);
      setIsSaveEnabled(true);
      
      // Load the bill data
      const response = await fetch(`/kraijai/api/share?id=${editBillId}`, {
        headers: {
          'Authorization': `Bearer ${profile.userId}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Loaded bill data:', data);
        
        // Map snake_case database columns to camelCase for frontend
        const mappedData = {
          ...data,
          vatEnabled: data.vat_enabled,
          vatPercent: data.vat_percent,
          vatCalculationType: data.vat_calculation_type || 'percentage',
          vatFixedAmount: data.vat_fixed_amount || 0,
          serviceChargeEnabled: data.service_charge_enabled,
          serviceChargePercent: data.service_charge_percent,
          serviceChargeCalculationType: data.service_charge_calculation_type || 'percentage',
          serviceChargeFixedAmount: data.service_charge_fixed_amount || 0
        };
        
        if (mappedData && (mappedData.people || mappedData.orders)) {
          // Update the state with loaded data
          if (setPeople) {
            setPeople(mappedData.people || []);
          }
          if (setOrders) {
            setOrders(mappedData.orders || []);
          }
          if (setPaymentInfo) {
            setPaymentInfo(mappedData.payment_info || {
              accountName: '',
              promptpay: '',
              fullName: '',
              bankName: '',
            });
          }
          
          // Load VAT and Service Charge settings
          if (setVatEnabled) {
            setVatEnabled(mappedData.vatEnabled ?? true);
          }
          if (setVatPercent) {
            setVatPercent(mappedData.vatPercent ?? 7);
          }
          if (setVatCalculationType) {
            setVatCalculationType(mappedData.vatCalculationType ?? 'percentage');
          }
          if (setVatFixedAmount) {
            setVatFixedAmount(mappedData.vatFixedAmount ?? 0);
          }
          if (setServiceChargeEnabled) {
            setServiceChargeEnabled(mappedData.serviceChargeEnabled ?? true);
          }
          if (setServiceChargePercent) {
            setServiceChargePercent(mappedData.serviceChargePercent ?? 10);
          }
          if (setServiceChargeCalculationType) {
            setServiceChargeCalculationType(mappedData.serviceChargeCalculationType ?? 'percentage');
          }
          if (setServiceChargeFixedAmount) {
            setServiceChargeFixedAmount(mappedData.serviceChargeFixedAmount ?? 0);
          }
          
          // Set empty state based on loaded data
          const isEmpty = isBillEmpty(mappedData.people || [], mappedData.orders || []);
          setIsCurrentBillEmpty(isEmpty);
          
          console.log('Bill data loaded successfully');
          toast.success('Bill loaded successfully!');
        }
      } else {
        console.error('Failed to load bill data:', response.status);
        toast.error('Failed to load bill data');
      }
    } catch (error) {
      console.error('Error loading bill data:', error);
      toast.error('Failed to load saved bill data');
    }
  };

  const handleNewBill = async (profile: any) => {
    console.log('No bill ID found, checking for existing empty bills...');
    
    try {
      const userId = await getDatabaseUserId(profile.userId);
      const userBillIds = await getUserBillSessions(userId);
      const existingEmptyBill = await findExistingEmptyBill(userBillIds);

      console.log('Found existing empty bills for user during init:', existingEmptyBill ? 1 : 0);

      let billToUse = null;

      if (existingEmptyBill) {
        billToUse = existingEmptyBill;
        console.log('Found existing empty bill for user, reusing:', billToUse.id);
      } else {
        console.log('Creating new bill in shared_bills...');
        billToUse = await createNewBill();
        console.log('Created new bill:', billToUse.id);
      }

      // Create bill session - only if we don't already have an active session for this bill
      if (billToUse) {
        const existingSession = await checkExistingSession(userId, billToUse.id);
        
        if (!existingSession) {
          console.log('Creating new bill session...');
          setCurrentBillId(billToUse.id);
          setIsSaveEnabled(true);
          setIsCurrentBillEmpty(true);
          if (!setBillIdCalledRef.current) {
            await setBillId(profile.userId, billToUse.id);
            setBillIdCalledRef.current = true;
          }
        } else {
          console.log('Bill session already exists, reusing...');
          setCurrentBillId(billToUse.id);
          setIsSaveEnabled(true);
          setIsCurrentBillEmpty(true);
        }
      }
    } catch (error) {
      console.error('Error handling new bill:', error);
      toast.error('Failed to initialize bill');
    }
  };

  const handleNewBillInGroup = async (profile: any, groupBillId: string) => {
    console.log('Creating new bill in group:', groupBillId);
    
    try {
      const newBillId = await createNewBillInGroup(profile.userId, groupBillId);
      
      if (!newBillId) {
        console.error('Error creating new bill in group');
        toast.error('Failed to create new bill in group');
        return;
      }

      // Check if specific members were selected
      const selectedMemberIds = searchParams.get('members');
      
      if (selectedMemberIds) {
        // Only add selected members
        const selectedIds = selectedMemberIds.split(',');
        
        // Try to get global members first (for members selected from global members)
        try {
          const globalMembers = await getGlobalMembersByIds(selectedIds);
          if (globalMembers.length > 0) {
            const peopleFromGlobalMembers = globalMembers.map(member => ({
              name: member.name,
              value: 0,
              promptpay: member.promptpay
            }));

            // Set the selected global members in the new bill
            if (setPeople) {
              setPeople(peopleFromGlobalMembers);
            }
          } else {
            // If no global members found, try group members (for backward compatibility)
            const groupMembers = await getGroupBillMembers(groupBillId);
            const selectedMembers = groupMembers.filter(member => 
              selectedIds.includes(member.id)
            );
            
            const peopleFromGroup = selectedMembers.map(member => ({
              name: member.name,
              value: 0,
              promptpay: member.promptpay
            }));

            // Set only the selected people in the new bill
            if (setPeople) {
              setPeople(peopleFromGroup);
            }
          }
        } catch (error) {
          console.error('Error fetching members by IDs:', error);
          // Fallback to empty bill
          if (setPeople) {
            setPeople([]);
          }
        }
      } else {
        // No members selected, create empty bill
        if (setPeople) {
          setPeople([]);
        }
      }

      console.log('Created new bill in group:', newBillId);
      
      // Create bill session
      setCurrentBillId(newBillId);
      setIsSaveEnabled(true);
      setIsCurrentBillEmpty(true);
      if (!setBillIdCalledRef.current) {
        await setBillId(profile.userId, newBillId);
        setBillIdCalledRef.current = true;
      }
      
      toast.success('New bill created in group successfully!');
    } catch (error) {
      console.error('Error creating new bill in group:', error);
      toast.error('Failed to create new bill in group');
    }
  };

  const handleCreateNewBill = async () => {
    if (!user?.userId || isCreatingNewBill) return;
    
    try {
      setIsCreatingNewBill(true);
      
      // Clean up any existing duplicate sessions for this user first
      await cleanupDuplicateSessionsForUser(user.userId);
      
      // Clean up orphaned empty bills first
      await cleanupOrphanedEmptyBills();
      
      const userId = await getDatabaseUserId(user.userId);
      const userBillIds = await getUserBillSessions(userId);
      const existingEmptyBill = await findExistingEmptyBill(userBillIds);

      console.log('Found existing empty bills for user:', existingEmptyBill ? 1 : 0);

      let billToUse = null;

      if (existingEmptyBill) {
        billToUse = existingEmptyBill;
        console.log('Found existing empty bill for user, reusing:', billToUse.id);
      } else {
        console.log('No existing empty bill found for user, creating new bill...');
        billToUse = await createNewBill();
        console.log('Created new bill:', billToUse.id);
      }

      // Set new bill ID and enable save - only create session if one doesn't exist
      if (billToUse) {
        const existingSession = await checkExistingSession(userId, billToUse.id);
        
        if (!existingSession) {
          setCurrentBillId(billToUse.id);
          setIsSaveEnabled(true);
          setIsCurrentBillEmpty(true);
          if (!setBillIdCalledRef.current) {
            await setBillId(user.userId, billToUse.id);
            setBillIdCalledRef.current = true;
          }
        } else {
          setCurrentBillId(billToUse.id);
          setIsSaveEnabled(true);
          setIsCurrentBillEmpty(true);
        }
        
        toast.success('New bill created successfully!');
      }
    } catch (error) {
      console.error('Error creating new bill:', error);
      toast.error('Failed to create new bill');
    } finally {
      setIsCreatingNewBill(false);
    }
  };

  const handleDeleteBill = async () => {
    if (!currentBillId || !user?.userId) return;
    
    try {
      const response = await fetch(`/kraijai/api/delete?id=${currentBillId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${user.userId}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete bill');
      }

      // Clear bill session
      await clearBillId(user.userId);
      
      setCurrentBillId(null);
      setIsCurrentBillEmpty(true);

      toast.success('Bill deleted successfully!');
    } catch (error) {
      console.error('Error deleting bill:', error);
      toast.error('Failed to delete bill');
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (!isInitialized && !liffReady) {
        console.warn('Initialization timeout, forcing ready state');
        setLiffReady(true);
        setIsInitialized(true);
      }
    }, 10000); // 10 second timeout

    // Reset refs when searchParams change
    const groupBillId = searchParams.get('group');
    const editBillId = searchParams.get('id');
    const billId = searchParams.get('bill');
    
    if (!groupBillId) {
      handleNewBillInGroupCalledRef.current = false;
    }
    if (!editBillId && !billId && !groupBillId) {
      handleNewBillCalledRef.current = false;
    }

    initializeApp();

    return () => clearTimeout(timeoutId);
  }, [searchParams]);

  return {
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
  };
}; 