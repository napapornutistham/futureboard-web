"use client";

import { useState, useCallback, useEffect, useRef, Suspense } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { toast } from 'react-hot-toast';
import { initLiff, isLoggedIn, login, getProfile, sendMessage } from '../../service/liff.service';
import { useUserStore } from '../../store/user.store';
import type { UserStore } from '../../store/user.store';
import { useRouter, useSearchParams } from 'next/navigation';
import { updateOrCreateUser } from '@/app/service/user.service';
import { useBillStore } from '@/app/store/bill.store';
import { loadBillId, cleanupDuplicateSessionsForUser } from '@/app/service/bill.service';
import Link from 'next/link';

// Add this helper function at the top of the file after imports
const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0
  }).format(Math.round(num));
};

// Add helper function to check if bill is empty
const isBillEmpty = (people: any[], orders: any[]) => {
  return people.length === 0 && orders.length === 0;
};

// Add helper function to cleanup orphaned empty bills
const cleanupOrphanedEmptyBills = async () => {
  try {
    // First, get all active bill IDs from sessions
    const { data: activeBillIds, error: activeError } = await supabase
      .from('bill_sessions')
      .select('bill_id')
      .eq('is_active', true);

    if (activeError) {
      console.error('Error fetching active bill IDs:', activeError);
      return;
    }

    const activeBillIdSet = new Set(activeBillIds?.map(session => session.bill_id) || []);

    // Then get all empty bills
    const { data: emptyBills, error: emptyError } = await supabase
      .from('shared_bills')
      .select('id')
      .eq('people', '[]')
      .eq('orders', '[]')
      .order('created_at', { ascending: false });

    if (emptyError) {
      console.error('Error fetching empty bills:', emptyError);
      return;
    }

    // Filter out bills that are associated with active sessions
    const orphanedBills = emptyBills?.filter(bill => !activeBillIdSet.has(bill.id)) || [];

    if (orphanedBills.length > 0) {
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
  } catch (error) {
    console.error('Error in cleanupOrphanedEmptyBills:', error);
  }
};

// Create a separate component that uses useSearchParams
function AppContent() {
  const [people, setPeople] = useState<{ name: string; value: number; promptpay?: string }[]>([]);
  const [newName, setNewName] = useState('');
  const [newPromptpay, setNewPromptpay] = useState('');
  const [activeTab, setActiveTab] = useState('users');
  const [isSaveEnabled, setIsSaveEnabled] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Add new states for orders
  const [orders, setOrders] = useState<{
    name: string;
    value: number;
    selectedPeople: string[];
    payer: string;
  }[]>([]);
  const [newOrder, setNewOrder] = useState('');
  const [newOrderValue, setNewOrderValue] = useState('');
  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);

  // Add state for selected payer
  const [selectedPayer, setSelectedPayer] = useState<string>('');

  const [showCopied, setShowCopied] = useState(false);

  // Add new state for payment info
  const [payment_info, setPaymentInfo] = useState({
    accountName: '',
    promptpay: '',
    fullName: '',
    bankName: '',
  });

  // Add new state for error message
  const [nameError, setNameError] = useState('');

  const [currentBillId, setCurrentBillId] = useState<string | null>(null);

  // Add new state for editing
  const [editingOrder, setEditingOrder] = useState<{
    index: number;
    name: string;
    value: number;
    selectedPeople: string[];
    payer: string;
  } | null>(null);
  const [editOrderName, setEditOrderName] = useState('');
  const [editOrderValue, setEditOrderValue] = useState('');
  const [editSelectedPeople, setEditSelectedPeople] = useState<string[]>([]);
  const [editSelectedPayer, setEditSelectedPayer] = useState('');
  const [editNameError, setEditNameError] = useState('');

  // Add new state for save button
  const [isSaving, setIsSaving] = useState(false);

  // Add new state for confirmation modal
  const [showSaveConfirmModal, setShowSaveConfirmModal] = useState(false);

  // Add new state for delete confirmation modal
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  // Add new state for editing person
  const [editingPerson, setEditingPerson] = useState<{
    index: number;
    name: string;
    promptpay?: string;
  } | null>(null);
  const [editPersonName, setEditPersonName] = useState('');
  const [editPersonPromptpay, setEditPersonPromptpay] = useState('');
  const [editPersonNameError, setEditPersonNameError] = useState('');

  const [liffReady, setLiffReady] = useState(false);
  const setUser = useUserStore((state: UserStore) => state.setUser);
  const user = useUserStore((state: UserStore) => state.user);

  const { billId, setBillId, clearBillId } = useBillStore();

  // Add new state for initialization
  const [isInitialized, setIsInitialized] = useState(false);

  // Add new state to track if current bill is empty
  const [isCurrentBillEmpty, setIsCurrentBillEmpty] = useState(true);

  // Add new state for create new bill loading
  const [isCreatingNewBill, setIsCreatingNewBill] = useState(false);

  // Add ref to track if cleanup has been performed
  const cleanupPerformedRef = useRef(false);

  // Add ref to track if initialization is in progress
  const initInProgressRef = useRef(false);

  // Add ref to track if setBillId has been called
  const setBillIdCalledRef = useRef(false);

  // Consolidate initialization logic into a single useEffect
  useEffect(() => {
    if (isInitialized || initInProgressRef.current) {
      console.log('App already initialized or initialization in progress, skipping...');
      return;
    }
    
    initInProgressRef.current = true;
    console.log('Starting app initialization...');
    
    const init = async () => {
      try {
        console.log('Initializing LIFF...');
        await initLiff();
        if (!isLoggedIn()) {
          console.log('User not logged in, redirecting to login...');
          login();
          return;
        }
        const profile = await getProfile();
        if (profile) {
          console.log('User profile loaded:', profile.userId);
          setUser(profile);
          
          // Update or create user in database
          await updateOrCreateUser(profile);
          
          // Clean up duplicate sessions for this user
          await cleanupDuplicateSessionsForUser(profile.userId);
          
          // Clean up orphaned empty bills only once per session
          if (!cleanupPerformedRef.current) {
            // Clean up orphaned empty bills
            console.log('Cleaning up orphaned empty bills...');
            await cleanupOrphanedEmptyBills();
            
            cleanupPerformedRef.current = true;
          }
          
          // Check if there's an id parameter in the URL for editing
          const editBillId = searchParams.get('id');
          
          if (editBillId) {
            console.log('Loading bill for editing:', editBillId);
            
            // Get the database user ID from LINE user ID
            const { data: userData, error: userError } = await supabase
              .from('users')
              .select('id')
              .eq('line_user_id', profile.userId)
              .maybeSingle();

            if (userError || !userData) {
              console.error('Error getting user ID:', userError);
              toast.error('Failed to verify user');
              return;
            }

            // First, verify that the current user owns this bill
            const { data: sessionData, error: sessionError } = await supabase
              .from('bill_sessions')
              .select('id')
              .eq('user_id', userData.id)
              .eq('bill_id', editBillId)
              .maybeSingle();

            if (sessionError) {
              console.error('Error checking bill ownership:', sessionError);
              toast.error('Failed to verify bill ownership');
              return;
            }

            if (!sessionData) {
              console.error('User does not own this bill');
              toast.error('You do not have permission to edit this bill');
              return;
            }

            setCurrentBillId(editBillId);
            setIsSaveEnabled(true);
            
            // Load the bill data
            try {
              const response = await fetch(`/kraijai/api/share?id=${editBillId}`, {
                headers: {
                  'Authorization': `Bearer ${profile.userId}`
                }
              });
              if (response.ok) {
                const data = await response.json();
                if (data && data.people && data.orders) {
                  setPeople(data.people || []);
                  setOrders(data.orders || []);
                  setPaymentInfo(data.payment_info || {
                    accountName: '',
                    promptpay: '',
                    fullName: '',
                    bankName: '',
                  });
                  // Set empty state based on loaded data
                  setIsCurrentBillEmpty(isBillEmpty(data.people || [], data.orders || []));
                }
              }
            } catch (error) {
              console.error('Error loading bill data:', error);
              toast.error('Failed to load saved bill data');
            }
          } else {
            console.log('No bill ID found, checking for existing empty bills...');
            
            // Get the database user ID from LINE user ID
            const { data: userData, error: userError } = await supabase
              .from('users')
              .select('id')
              .eq('line_user_id', profile.userId)
              .maybeSingle();

            if (userError || !userData) {
              console.error('Error getting user ID:', userError);
              toast.error('Failed to verify user');
              return;
            }

            // Get the user's bill sessions first
            const { data: userSessions, error: sessionError } = await supabase
              .from('bill_sessions')
              .select('bill_id')
              .eq('user_id', userData.id);

            if (sessionError) {
              console.error('Error fetching user sessions:', sessionError);
              toast.error('Failed to check for existing bills');
              return;
            }

            const userBillIds = userSessions?.map(session => session.bill_id) || [];

            // Check if there's an existing empty bill for this user
            let existingEmptyBill = null;
            if (userBillIds.length > 0) {
              const { data: existingEmptyBills, error: fetchError } = await supabase
                .from('shared_bills')
                .select('id')
                .eq('people', '[]')
                .eq('orders', '[]')
                .in('id', userBillIds)
                .order('created_at', { ascending: false })
                .limit(1);

              if (fetchError) {
                console.error('Error checking for existing empty bills:', fetchError);
                toast.error('Failed to check for existing bills');
                return;
              }

              existingEmptyBill = existingEmptyBills?.[0] || null;
            }

            console.log('Found existing empty bills for user during init:', existingEmptyBill ? 1 : 0);

            let billToUse = null;

            // If we found an existing empty bill for this user, use it
            if (existingEmptyBill) {
              billToUse = existingEmptyBill;
              console.log('Found existing empty bill for user, reusing:', billToUse.id);
            } else {
              // Create a new bill in shared_bills
              console.log('Creating new bill in shared_bills...');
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
                  expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                  updated_at: new Date().toISOString()
                })
                .select()
                .single();

              if (createError) {
                console.error('Error creating new bill:', createError);
                toast.error('Failed to create new bill');
                return;
              }

              billToUse = newBill;
              console.log('Created new bill:', billToUse.id);
            }

            // Create bill session - only if we don't already have an active session for this bill
            if (billToUse) {
              // Check if we already have an active session for this bill
              const { data: existingSession, error: sessionCheckError } = await supabase
                .from('bill_sessions')
                .select('id')
                .eq('user_id', userData.id)
                .eq('bill_id', billToUse.id)
                .eq('is_active', true)
                .maybeSingle();

              if (sessionCheckError) {
                console.error('Error checking existing session:', sessionCheckError);
              } else if (!existingSession) {
                // Only create session if one doesn't exist
                console.log('Creating new bill session...');
                setCurrentBillId(billToUse.id);
                setIsSaveEnabled(true);
                setIsCurrentBillEmpty(true);
                if (!setBillIdCalledRef.current) {
                  await setBillId(profile.userId, billToUse.id);
                  setBillIdCalledRef.current = true;
                }
              } else {
                // Session already exists, just set the current bill ID
                console.log('Bill session already exists, reusing...');
                setCurrentBillId(billToUse.id);
                setIsSaveEnabled(true);
                setIsCurrentBillEmpty(true);
              }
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

    init();
  }, [setUser, setBillId, searchParams]);

  // Keep the update effect for saving changes
  useEffect(() => {
    const updateBillData = async () => {
      if (!currentBillId || (people.length === 0 && orders.length === 0)) return;

      const { error } = await supabase
        .from('shared_bills')
        .update({
          people,
          orders,
          payment_info: payment_info,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', currentBillId);

      if (error) {
        console.error('Error updating bill data:', error);
        toast.error('Failed to save changes');
      }
    };

    // Debounce the update operation
    const timeoutId = setTimeout(updateBillData, 1000);
    return () => clearTimeout(timeoutId);
  }, [people, orders, payment_info, currentBillId]);

  // Track if current bill is empty
  useEffect(() => {
    if (currentBillId) {
      setIsCurrentBillEmpty(isBillEmpty(people, orders));
    }
  }, [people, orders, currentBillId]);

  const handleAddPerson = () => {
    // Clear any previous error
    setNameError('');
    
    if (!newName.trim()) {
      setNameError('Name is required!');
      return;
    }

    // Check if name already exists (case insensitive)
    const nameExists = people.some(
      person => person.name.toLowerCase() === newName.toLowerCase()
    );

    if (nameExists) {
      setNameError('This name already exists!');
      return;
    }

    setPeople([...people, { 
      name: newName, 
      value: 0,
      promptpay: newPromptpay || undefined
    }]);
    setNewName('');
    setNewPromptpay('');
  };

  const handleRemovePerson = (index: number) => {
    const personToRemove = people[index].name;
    const newPeople = people.filter((_, i) => i !== index);
    setPeople(newPeople);

    // Update orders by removing the person from selectedPeople arrays
    const updatedOrders = orders.map(order => {
      if (order.selectedPeople.includes(personToRemove)) {
        // If this was the only person in the order, we'll filter out the order entirely
        if (order.selectedPeople.length === 1) {
          return null;
        }
        // Otherwise, remove the person from the split
        return {
          ...order,
          selectedPeople: order.selectedPeople.filter(name => name !== personToRemove)
        };
      }
      return order;
    }).filter((order): order is NonNullable<typeof order> => order !== null);

    setOrders(updatedOrders);
    // Also remove the person from currently selected people if they were selected
    setSelectedPeople(prev => prev.filter(name => name !== personToRemove));
  };

  // Update handleAddOrder to include payer
  const handleAddOrder = () => {
    if (newOrder && newOrderValue && selectedPeople.length > 0 && selectedPayer) {
      setOrders([
        ...orders,
        {
          name: newOrder,
          value: parseFloat(newOrderValue),
          selectedPeople: [...selectedPeople],
          payer: selectedPayer,
        },
      ]);
      setNewOrder('');
      setNewOrderValue('');
      setSelectedPeople([]);
      setSelectedPayer('');
    }
  };

  // Add function to handle person selection
  const togglePersonSelection = (name: string) => {
    setSelectedPeople(prev =>
      prev.includes(name)
        ? prev.filter(n => n !== name)
        : [...prev, name]
    );
  };

  // Add function to remove order
  const handleRemoveOrder = (index: number) => {
    setOrders(orders.filter((_, i) => i !== index));
  };

  // Add calculateTotal function
  // const calculateTotal = () => {
  //   return orders.reduce((sum, order) => sum + (order.value || 0), 0);
  // };

  const handleSubmitBill = async () => {
    if (!currentBillId) {
      toast.error('Please save the bill first before submitting');
      return;
    }

    if (people.length === 0 || orders.length === 0) {
      toast.error('Please add people and orders before submitting the bill');
      return;
    }

    try {
      // Calculate bill summary
      const totalAmount = orders.reduce((sum, order) => sum + order.value, 0);
      const personBalances = people.map(person => {
        const { paid, owes, balance } = calculatePersonBalance(person.name);
        return {
          name: person.name,
          paid,
          owes,
          balance
        };
      });

      const paymentDetails = calculatePaymentDetails(people);

      // Create message content
      let messageText = `🍽️ Bill Summary\n\n`;
      messageText += `Total Amount: ${formatNumber(totalAmount)} THB\n`;
      messageText += `Number of Orders: ${orders.length}\n`;
      messageText += `Number of People: ${people.length}\n\n`;

      messageText += `📋 Orders:\n`;
      orders.forEach((order, index) => {
        messageText += `${index + 1}. ${order.name} - ${formatNumber(order.value)} THB\n`;
        messageText += `   Split between: ${order.selectedPeople.join(', ')}\n`;
        messageText += `   Paid by: ${order.payer}\n\n`;
      });

      messageText += `💰 Individual Balances:\n`;
      personBalances.forEach(person => {
        messageText += `${person.name}:\n`;
        messageText += `  Paid: ${formatNumber(person.paid)} THB\n`;
        messageText += `  Owes: ${formatNumber(person.owes)} THB\n`;
        messageText += `  Balance: ${formatNumber(person.balance)} THB\n\n`;
      });

      if (paymentDetails.length > 0) {
        messageText += `💸 Payment Instructions:\n`;
        paymentDetails.forEach((payment, index) => {
          messageText += `${index + 1}. ${payment.from} → ${payment.to}: ${formatNumber(payment.amount)} THB\n`;
        });
      } else {
        messageText += `✅ All payments are settled!\n`;
      }

      messageText += `\n📱 View full bill: ${window.location.origin}/kraijai/share/${currentBillId}`;

      // Send message through LIFF
      await sendMessage([
        {
          type: 'text',
          text: messageText
        }
      ]);

      toast.success('Bill submitted successfully! Check your LINE chat.');
    } catch (error) {
      console.error('Error submitting bill:', error);
      toast.error('Failed to submit bill. Please try again.');
    }
  }

  const handleShare = async () => {
    if (!currentBillId) {
      toast.error('Please save the bill first before sharing');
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
      toast.error('Failed to generate share link. Please try saving the bill again.');
    }
  };

  // Update handleCopyLink similarly
  const handleCopyLink = useCallback(async () => {
    const shareData = {
      orders,
      people: people.map(person => ({
        name: person.name,
        promptpay: person.promptpay
      })),
      payment_info: payment_info,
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
      toast.error('Failed to copy share link');
    }
  }, [orders, people, payment_info]);

  // Add calculatePersonBalance function
  const calculatePersonBalance = (personName: string) => {
    const personOwes = orders.reduce((sum, order) => {
      if (order.selectedPeople.includes(personName)) {
        return sum + (order.value / order.selectedPeople.length);
      }
      return sum;
    }, 0);

    const personPaid = orders.reduce((sum, order) => {
      if (order.payer === personName) {
        return sum + order.value;
      }
      return sum;
    }, 0);

    return {
      paid: personPaid,
      owes: personOwes,
      balance: personPaid - personOwes
    };
  };

  // Add this new handler function
  const handleToggleAllPeople = () => {
    if (selectedPeople.length === people.length) {
      // If all are selected, deselect all
      setSelectedPeople([]);
    } else {
      // Otherwise, select all
      setSelectedPeople(people.map(person => person.name));
    }
  };

  // Add function to handle order edit
  const handleEditOrder = (index: number) => {
    const order = orders[index];
    setEditingOrder({
      index,
      name: order.name,
      value: order.value,
      selectedPeople: [...order.selectedPeople],
      payer: order.payer
    });
    setEditOrderName(order.name);
    setEditOrderValue(order.value.toString());
    setEditSelectedPeople([...order.selectedPeople]);
    setEditSelectedPayer(order.payer);
    setEditNameError('');
  };

  // Add function to save edited order
  const handleSaveEdit = () => {
    if (!editingOrder) return;

    // Check for duplicate order names (excluding the current order)
    const nameExists = orders.some(
      (order, index) => 
        index !== editingOrder.index && 
        order.name.toLowerCase() === editOrderName.toLowerCase()
    );

    if (nameExists) {
      setEditNameError('This order name already exists!');
      return;
    }

    const updatedOrders = [...orders];
    updatedOrders[editingOrder.index] = {
      name: editOrderName,
      value: parseFloat(editOrderValue),
      selectedPeople: [...editSelectedPeople],
      payer: editSelectedPayer
    };

    setOrders(updatedOrders);
    setEditingOrder(null);
    setEditOrderName('');
    setEditOrderValue('');
    setEditSelectedPeople([]);
    setEditSelectedPayer('');
    setEditNameError('');
  };

  // Modify handleToggleSave to show confirmation
  const handleToggleSave = () => {
    const newSaveState = !isSaveEnabled;
    
    if (newSaveState) {
      // If enabling save, proceed directly
      setIsSaveEnabled(true);
      if (currentBillId) {
        if (user?.userId) setBillId(user.userId, currentBillId);
        handleSave();
      }
    } else {
      // If disabling save, show confirmation
      setShowSaveConfirmModal(true);
    }
  };

  // Add handler for confirming save disable
  const handleConfirmSaveDisable = () => {
    if (user?.userId) clearBillId(user.userId);
    setIsSaveEnabled(false);
    setIsCurrentBillEmpty(true);
    setShowSaveConfirmModal(false);
  };

  // Add handler for canceling save disable
  const handleCancelSaveDisable = () => {
    setShowSaveConfirmModal(false);
  };

  // Modify handleSave to return a promise
  const handleSave = async () => {
    if (!currentBillId) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('shared_bills')
        .update({
          people,
          orders,
          payment_info: payment_info,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', currentBillId);

      if (error) {
        console.error('Error saving bill:', error);
        toast.error('Failed to save changes');
        // If save fails, disable auto-save
        setIsSaveEnabled(false);
        if (user?.userId) clearBillId(user.userId);
      } else {
        toast.success('Changes saved successfully');
      }
    } catch (error) {
      console.error('Error saving bill:', error);
      toast.error('Failed to save changes');
      // If save fails, disable auto-save
      setIsSaveEnabled(false);
      if (user?.userId) clearBillId(user.userId);
    } finally {
      setIsSaving(false);
    }
  };

  // Add handleEditPerson function
  const handleEditPerson = (index: number) => {
    const person = people[index];
    setEditingPerson({
      index,
      name: person.name,
      promptpay: person.promptpay
    });
    setEditPersonName(person.name);
    setEditPersonPromptpay(person.promptpay || '');
    setEditPersonNameError('');
  };

  // Add handleSavePersonEdit function
  const handleSavePersonEdit = () => {
    if (!editingPerson) return;

    // Check for duplicate names (excluding the current person)
    const nameExists = people.some(
      (person, index) => 
        index !== editingPerson.index && 
        person.name.toLowerCase() === editPersonName.toLowerCase()
    );

    if (nameExists) {
      setEditPersonNameError('This name already exists!');
      return;
    }

    const updatedPeople = [...people];
    updatedPeople[editingPerson.index] = {
      ...updatedPeople[editingPerson.index],
      name: editPersonName,
      promptpay: editPersonPromptpay || undefined
    };

    setPeople(updatedPeople);
    setEditingPerson(null);
    setEditPersonName('');
    setEditPersonPromptpay('');
    setEditPersonNameError('');
  };

  // Add calculatePaymentDetails function
  const calculatePaymentDetails = (people: { name: string }[]) => {
    const balances = people.map(person => ({
      name: person.name,
      ...calculatePersonBalance(person.name)
    }));

    const debtors = balances.filter(p => p.balance < 0).sort((a, b) => a.balance - b.balance);
    const creditors = balances.filter(p => p.balance > 0).sort((a, b) => b.balance - a.balance);

    const payments = [];

    for (const debtor of debtors) {
      let remainingDebt = Math.abs(debtor.balance);
      
      for (const creditor of creditors) {
        if (remainingDebt <= 0 || creditor.balance <= 0) continue;
        
        const paymentAmount = Math.min(remainingDebt, creditor.balance);
        if (paymentAmount > 0) {
          payments.push({
            from: debtor.name,
            to: creditor.name,
            amount: paymentAmount
          });
          remainingDebt -= paymentAmount;
          creditor.balance -= paymentAmount;
        }
      }
    }
    
    return payments;
  };

  // Add handler for creating new bill
  const handleCreateNewBill = async () => {
    if (!user?.userId || isCreatingNewBill) return;
    
    try {
      setIsCreatingNewBill(true);
      
      // Clean up any existing duplicate sessions for this user first
      await cleanupDuplicateSessionsForUser(user.userId);
      
      // Clean up orphaned empty bills first
      await cleanupOrphanedEmptyBills();
      
      // Get the database user ID from LINE user ID
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('line_user_id', user.userId)
        .maybeSingle();

      if (userError || !userData) {
        console.error('Error getting user ID:', userError);
        toast.error('Failed to verify user');
        return;
      }

      // First, check if there's an existing empty bill for this user
      // Get the user's bill sessions first
      const { data: userSessions, error: sessionError } = await supabase
        .from('bill_sessions')
        .select('bill_id')
        .eq('user_id', userData.id);

      if (sessionError) {
        console.error('Error fetching user sessions:', sessionError);
        toast.error('Failed to check for existing bills');
        return;
      }

      const userBillIds = userSessions?.map(session => session.bill_id) || [];

      // Now check for empty bills that belong to this user
      let existingEmptyBill = null;
      if (userBillIds.length > 0) {
        const { data: existingEmptyBills, error: fetchError } = await supabase
          .from('shared_bills')
          .select('id')
          .eq('people', '[]')
          .eq('orders', '[]')
          .in('id', userBillIds)
          .order('created_at', { ascending: false })
          .limit(1);

        if (fetchError) {
          console.error('Error checking for existing empty bills:', fetchError);
          toast.error('Failed to check for existing bills');
          return;
        }

        existingEmptyBill = existingEmptyBills?.[0] || null;
      }

      console.log('Found existing empty bills for user:', existingEmptyBill ? 1 : 0);

      // If we found an existing empty bill for this user, reuse it
      if (existingEmptyBill) {
        const existingBillId = existingEmptyBill.id;
        console.log('Found existing empty bill for user, reusing:', existingBillId);
        
        // Check if we already have an active session for this bill
        const { data: existingSession, error: sessionCheckError } = await supabase
          .from('bill_sessions')
          .select('id')
          .eq('user_id', userData.id)
          .eq('bill_id', existingBillId)
          .eq('is_active', true)
          .maybeSingle();

        if (sessionCheckError) {
          console.error('Error checking existing session:', sessionCheckError);
        } else if (!existingSession) {
          // Only create session if one doesn't exist
          setCurrentBillId(existingBillId);
          setIsSaveEnabled(true);
          setIsCurrentBillEmpty(true);
          if (!setBillIdCalledRef.current) {
            await setBillId(user.userId, existingBillId);
            setBillIdCalledRef.current = true;
          }
        } else {
          // Session already exists, just set the current bill ID
          setCurrentBillId(existingBillId);
          setIsSaveEnabled(true);
          setIsCurrentBillEmpty(true);
        }
        
        // Reset all state to fresh bill
        setPeople([]);
        setOrders([]);
        setNewName('');
        setNewPromptpay('');
        setNewOrder('');
        setNewOrderValue('');
        setSelectedPeople([]);
        setSelectedPayer('');
        setPaymentInfo({
          accountName: '',
          promptpay: '',
          fullName: '',
          bankName: '',
        });
        setNameError('');
        setEditingOrder(null);
        setEditingPerson(null);
        setEditOrderName('');
        setEditOrderValue('');
        setEditSelectedPeople([]);
        setEditSelectedPayer('');
        setEditNameError('');
        setEditPersonName('');
        setEditPersonPromptpay('');
        setEditPersonNameError('');
        
        toast.success('New bill session started!');
        return;
      }

      // If no existing empty bill found for this user, create a new one
      console.log('No existing empty bill found for user, creating new bill...');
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
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creating new bill:', createError);
        toast.error('Failed to create new bill');
        return;
      }

      // Reset all state to fresh bill
      setPeople([]);
      setOrders([]);
      setNewName('');
      setNewPromptpay('');
      setNewOrder('');
      setNewOrderValue('');
      setSelectedPeople([]);
      setSelectedPayer('');
      setPaymentInfo({
        accountName: '',
        promptpay: '',
        fullName: '',
        bankName: '',
      });
      setNameError('');
      setEditingOrder(null);
      setEditingPerson(null);
      setEditOrderName('');
      setEditOrderValue('');
      setEditSelectedPeople([]);
      setEditSelectedPayer('');
      setEditNameError('');
      setEditPersonName('');
      setEditPersonPromptpay('');
      setEditPersonNameError('');

      // Set new bill ID and enable save - only create session if one doesn't exist
      if (newBill) {
        console.log('Created new bill:', newBill.id);
        
        // Check if we already have an active session for this bill
        const { data: existingSession, error: sessionCheckError } = await supabase
          .from('bill_sessions')
          .select('id')
          .eq('user_id', userData.id)
          .eq('bill_id', newBill.id)
          .eq('is_active', true)
          .maybeSingle();

        if (sessionCheckError) {
          console.error('Error checking existing session:', sessionCheckError);
        } else if (!existingSession) {
          // Only create session if one doesn't exist
          setCurrentBillId(newBill.id);
          setIsSaveEnabled(true);
          setIsCurrentBillEmpty(true);
          if (!setBillIdCalledRef.current) {
            await setBillId(user.userId, newBill.id);
            setBillIdCalledRef.current = true;
          }
        } else {
          // Session already exists, just set the current bill ID
          setCurrentBillId(newBill.id);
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

  // Add handler for deleting current bill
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
      
      // Reset all state
      setPeople([]);
      setOrders([]);
      setNewName('');
      setNewPromptpay('');
      setNewOrder('');
      setNewOrderValue('');
      setSelectedPeople([]);
      setSelectedPayer('');
      setPaymentInfo({
        accountName: '',
        promptpay: '',
        fullName: '',
        bankName: '',
      });
      setNameError('');
      setEditingOrder(null);
      setEditingPerson(null);
      setEditOrderName('');
      setEditOrderValue('');
      setEditSelectedPeople([]);
      setEditSelectedPayer('');
      setEditNameError('');
      setEditPersonName('');
      setEditPersonPromptpay('');
      setEditPersonNameError('');
      setCurrentBillId(null);
      setIsSaveEnabled(false);
      setIsCurrentBillEmpty(true);
      setShowDeleteConfirmModal(false);

      toast.success('Bill deleted successfully!');
    } catch (error) {
      console.error('Error deleting bill:', error);
      toast.error('Failed to delete bill');
    }
  };

  if (!liffReady || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl bg-[#FBFFE9] dark:bg-gray-900 dark:text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFFE9] dark:bg-gray-900 text-gray-800 dark:text-gray">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl md:text-5xl font-bold mb-8 text-center dark:text-[#FBFFE9]">KraiJai</h1>

        {/* Sticky View My Bills Button */}
        <Link
          href="/kraijai/list"
          className="fixed top-8 right-8 z-50 bg-white/80 dark:bg-[#FBFFE9] text-black p-3 rounded-full shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] transition-all duration-300 ease-in-out transform hover:scale-110 hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] focus:outline-none focus:ring-2 focus:ring-[#829aff] focus:ring-offset-2 border-2 border-black"
          aria-label="View My Bills"
          title="View My Bills"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 20"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </Link>

        <div className="flex mb-6 gap-4 justify-center">
          <button
            className={`py-2 px-6 font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
              activeTab === 'users'
                ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
            }`}
            onClick={() => setActiveTab('users')}
          >
            Members
          </button>
          <button
            className={`py-2 px-6 font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
              activeTab === 'orders'
                ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
            }`}
            onClick={() => setActiveTab('orders')}
          >
            Orders
          </button>
        </div>

        <div className={`mb-6 space-y-4 ${activeTab === 'users' ? 'block' : 'hidden'}`} id="bill-user-form">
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
        </div>

        <div className={`mb-6 space-y-4 ${activeTab === 'orders' ? 'block' : 'hidden'}`} id="bill-order-form">
          <div className="space-y-4 bg-white/80 dark:bg-[#FBFFE9] p-4 sm:p-6 rounded-lg border-2 border-black dark:border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4">
              <input
                type="text"
                value={newOrder}
                onChange={(e) => setNewOrder(e.target.value)}
                placeholder="Order"
                className="w-full border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
              />
              <input
                type="number"
                value={newOrderValue}
                onChange={(e) => setNewOrderValue(e.target.value)}
                placeholder="Amount"
                className="w-full sm:w-32 border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
              />
            </div>

            <div className="border-2 border-black dark:border-white p-3 sm:p-4 rounded-lg bg-white/50 dark:bg-gray-700">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-3">
                <p className="font-bold dark:text-white text-sm sm:text-base">Select people to split with:</p>
                <button
                  onClick={handleToggleAllPeople}
                  className="flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out bg-white/80 dark:bg-[#FBFFE9] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] w-fit"
                  title={selectedPeople.length === people.length ? "Deselect All" : "Select All"}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    {selectedPeople.length === people.length ? (
                      <path fillRule="evenodd" d="M4 10a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H4.75A.75.75 0 014 10z" clipRule="evenodd" />
                    ) : (
                      <path fillRule="evenodd" d="M10 5a.75.75 0 01.75.75v3.5h3.5a.75.75 0 010 1.5h-3.5v3.5a.75.75 0 01-1.5 0v-3.5h-3.5a.75.75 0 010-1.5h3.5v-3.5A.75.75 0 0110 5z" clipRule="evenodd" />
                    )}
                  </svg>
                  {selectedPeople.length === people.length ? "Deselect All" : "Select All"}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {people.map((person, index) => (
                  <button
                    key={index}
                    onClick={() => togglePersonSelection(person.name)}
                    className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out text-sm ${
                      selectedPeople.includes(person.name)
                        ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                        : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                    }`}
                  >
                    {person.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-2 border-black dark:border-white p-3 sm:p-4 rounded-lg bg-white/50 dark:bg-gray-700">
              <p className="font-bold mb-3 dark:text-white text-sm sm:text-base">Who paid for this order?</p>
              <div className="flex flex-wrap gap-2">
                {people.map((person, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedPayer(person.name)}
                    className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out text-sm ${
                      selectedPayer === person.name
                        ? 'bg-green-500 text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                        : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                    }`}
                  >
                    {person.name}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleAddOrder}
              disabled={!newOrder || !newOrderValue || selectedPeople.length === 0 || !selectedPayer}
              className="w-full bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none"
            >
              Add Order
            </button>
          </div>

          <div className="space-y-4 mt-6">
            {orders.map((order, index) => (
              <div key={index} className="bg-white/80 dark:bg-[#FBFFE9] p-4 sm:p-6 rounded-lg border-2 border-black dark:border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg sm:text-xl break-words">{order.name}</h3>
                    <p className="text-sm">Amount: {formatNumber(order.value)} THB</p>
                    <p className="text-sm">Per Person: {formatNumber(order.value / order.selectedPeople.length)} THB</p>
                    <p className="text-sm">Paid by: {order.payer}</p>
                    <p className="text-sm break-words">Split between: {order.selectedPeople.join(', ')}</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleEditOrder(index)}
                      className="bg-[#829aff] text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleRemoveOrder(index)}
                      className="bg-red-500 text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {orders.length > 0 && (
            <div className="mt-6 p-4 sm:p-6 bg-white/80 dark:bg-[#FBFFE9] border-2 border-black dark:border-black rounded-lg shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
                <h2 className="font-bold text-xl sm:text-2xl">Summary</h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleCopyLink}
                    className="bg-[#829aff] text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out relative text-sm"
                    title="Copy share link"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                      <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                    </svg>
                    {showCopied && (
                      <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-black text-white text-sm py-1 px-2 rounded">
                        Copied!
                      </div>
                    )}
                  </button>
                  <button
                    onClick={handleShare}
                    className="bg-green-500 text-white px-3 sm:px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                  >
                    Review Bill
                  </button>
                  <button
                    onClick={handleSubmitBill}
                    className="bg-orange-500 text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                    title="Share Bill"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                    </svg>
                  </button>
                </div>
              </div>
              <p className="font-bold text-base sm:text-lg border-b-2 border-black pb-3 flex flex-col sm:flex-row sm:justify-between gap-2">
                <span>Total Orders:</span>
                <span>{formatNumber(orders.reduce((sum, order) => sum + order.value, 0))} THB</span>
              </p>
              <div className="mt-4 space-y-3">
                {people.map((person) => {
                  const { paid, owes, balance } = calculatePersonBalance(person.name);
                  return (
                    <div key={person.name} className="font-mono flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-black py-3 gap-2">
                      <span className="break-words">{person.name}</span>
                      <div className="text-right text-sm sm:text-base">
                        <div>Paid: {formatNumber(paid)} THB</div>
                        <div>Owes: {formatNumber(owes)} THB</div>
                        <div className={balance >= 0 ? 'text-green-900 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                          Balance: {formatNumber(balance)} THB
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Payment Instructions section */}
              <div className="mt-6">
                <h3 className="font-bold text-base sm:text-lg mb-3">Payment Instructions</h3>
                {(() => {
                  const paymentDetails = calculatePaymentDetails(people);
                  if (paymentDetails.length === 0) {
                    return <p className="font-bold text-blue-800 dark:text-blue-400">All payments are settled!</p>;
                  }
                  return (
                    <div className="space-y-2">
                      {paymentDetails.map((payment, index) => (
                        <div key={index} className="bg-white/80 dark:bg-[#FBFFE9] p-3 rounded-md border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
                          <p className="font-bold break-words">
                            {payment.from} should pay {payment.to}
                          </p>
                          <p className="text-base sm:text-lg">
                            Amount: {formatNumber(payment.amount)} THB
                          </p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          <div className="bg-yellow-100/80 dark:bg-yellow-900/80 p-4 sm:p-6 rounded-lg border-2 border-black dark:border-white dark:text-white">
            <h3 className="font-bold mb-3">📝 How to use:</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm">
              <li>Enter the order name and total amount</li>
              <li>Select who&apos;s splitting this order (use &quot;Select All&quot; button to select everyone)</li>
              <li>Choose who paid for this specific order</li>
              <li>The amount will be split equally between selected people</li>
              <li>Click &quot;Edit&quot; to modify order details, split selection, or payer</li>
              <li>Review the summary which shows individual balances and payment instructions</li>
              <li>Use &quot;Copy&quot; to copy the share link, &quot;Review Bill&quot; to view the bill page, or &quot;Share&quot; to send via LINE</li>
              <li>Payment instructions show who needs to pay whom to settle all debts</li>
            </ol>
          </div>
        </div>

        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:justify-end gap-2 items-stretch sm:items-center">
            <button
              onClick={handleCreateNewBill}
              disabled={isCreatingNewBill}
              className="bg-green-500 text-white px-4 sm:px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              {isCreatingNewBill ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
                  Creating...
                </>
              ) : (
                <>
                  Create New Bill
                </>
              )}
            </button>
            {currentBillId && (
              <button
                onClick={() => setShowDeleteConfirmModal(true)}
                className="bg-red-500 text-white px-4 sm:px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out flex items-center justify-center gap-2 text-sm sm:text-base"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Delete Bill
              </button>
            )}
          </div>
        </div>

        <footer className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400 border-t-2 border-black dark:border-white pt-4">
          <p>© {new Date().getFullYear()} KraiJai. All rights reserved.</p>
          <p className="mt-1">Made with 💖 by <a href="/"  target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">Futureboard</a></p>
        </footer>
      </div>

      {/* Modals */}
      {showSaveConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4">⚠️ Warning</h2>
            <p className="mb-4">Are you sure you want to disable auto-save? Your saved data will be removed from your browser.</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={handleCancelSaveDisable}
                className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSaveDisable}
                className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                Disable Save
              </button>
            </div>
          </div>
        </div>
      )}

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

      {editingOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4">Edit Order</h2>
            
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={editOrderName}
                  onChange={(e) => {
                    setEditOrderName(e.target.value);
                    setEditNameError('');
                  }}
                  placeholder="Order Name"
                  className={`w-full border-2 ${editNameError ? 'border-red-500' : 'border-black dark:border-white'} p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20`}
                />
                {editNameError && (
                  <div className="bg-[#BE5103] text-sm mt-1">{editNameError}</div>
                )}
              </div>

              <div>
                <input
                  type="number"
                  value={editOrderValue}
                  onChange={(e) => setEditOrderValue(e.target.value)}
                  placeholder="Amount"
                  className="w-full border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
                />
              </div>

              <div className="border-2 border-black dark:border-white p-4 rounded-lg bg-white/50 dark:bg-gray-700">
                <p className="font-bold mb-3">Select people to split with:</p>
                <div className="flex flex-wrap gap-2">
                  {people.map((person, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setEditSelectedPeople(prev =>
                          prev.includes(person.name)
                            ? prev.filter(n => n !== person.name)
                            : [...prev, person.name]
                        );
                      }}
                      className={`px-4 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
                        editSelectedPeople.includes(person.name)
                          ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                          : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                      }`}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-2 border-black dark:border-white p-4 rounded-lg bg-white/50 dark:bg-gray-700">
                <p className="font-bold mb-3">Who paid for this order?</p>
                <div className="flex flex-wrap gap-2">
                  {people.map((person, index) => (
                    <button
                      key={index}
                      onClick={() => setEditSelectedPayer(person.name)}
                      className={`px-4 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
                        editSelectedPayer === person.name
                          ? 'bg-green-500 text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                          : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                      }`}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setEditingOrder(null);
                    setEditOrderName('');
                    setEditOrderValue('');
                    setEditSelectedPeople([]);
                    setEditSelectedPayer('');
                    setEditNameError('');
                  }}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editOrderName || !editOrderValue || editSelectedPeople.length === 0 || !editSelectedPayer}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4 text-red-600">🗑️ Delete Bill</h2>
            <p className="mb-4">Are you sure you want to delete this bill? This action cannot be undone and will permanently remove all bill data.</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDeleteConfirmModal(false)}
                className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteBill}
                className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                Delete Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Loading component for Suspense fallback
function AppLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-300">Loading...</p>
      </div>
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
