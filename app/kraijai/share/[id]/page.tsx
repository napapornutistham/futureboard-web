"use client";

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { useBillStore } from '@/app/store/bill.store';
import { useUserStore } from '@/app/store/user.store';
import { initLiff, isLoggedIn, login, getProfile, sendMessage, checkLiffEnvironment, waitForLiffReady } from '@/app/service/liff.service';
import { updateOrCreateUser } from '@/app/service/user.service';
import { formatNumber, calculatePersonBalanceWithCharges, calculatePaymentDetails, calculateVatAmount, calculateServiceChargeAmount, calculateTotalWithCharges, generateBillMessage } from '@/app/kraijai/app/utils/billUtils';
import { useLanguage } from '@/lib/LanguageContext';
import { LanguageSwitcher } from '@/lib/LanguageContext';

const BASE_URL = process.env.NODE_ENV === 'development' ? '/kraijai' : '';

interface Order {
  name: string;
  value: number;
  payer: string;
  selectedPeople: string[];
}

interface Person {
  name: string;
  paid: number;
  owes: number;
  balance: number;
  promptpay?: string;
}

interface ShareData {
  orders: Order[];
  people: Person[];
  payment_info?: {
    fullName?: string;
    accountName?: string;
    bankName?: string;
    promptpay?: string;
  };
  totalAmount: number;
  timestamp: number;
  updated_at: string;
  // VAT and Service Charge settings
  vatEnabled?: boolean;
  vatPercent?: number;
  serviceChargeEnabled?: boolean;
  serviceChargePercent?: number;
}

interface PaymentDetail {
  from: string;
  to: string;
  amount: number;
}

function calculateTotalAmount(orders: Order[]): number {
  return orders.reduce((sum, order) => sum + order.value, 0);
}

function calculatePersonalSummary(person: string, orders: Order[]): Person {
  let paid = 0;
  let owes = 0;

  orders.forEach(order => {
    if (order.payer === person) {
      paid += order.value;
    }
    if (order.selectedPeople.includes(person)) {
      owes += order.value / order.selectedPeople.length;
    }
  });

  return {
    name: person,
    paid,
    owes,
    balance: paid - owes,
    promptpay: undefined
  };
}

export default function SharedBill() {
  const params = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareData, setShareData] = useState<ShareData | null>(null);
  const [copiedPromptpay, setCopiedPromptpay] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [liffReady, setLiffReady] = useState(false);
  const { billId, loadBillId: loadBillIdFromStore } = useBillStore();
  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);
  const { t } = useLanguage();

  // Add state for delete confirmation
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  // Add ref to track if bill has been loaded
  const billLoadedRef = useRef(false);

  const handleCopyPromptpay = (promptpay: string) => {
    navigator.clipboard.writeText(promptpay);
    setCopiedPromptpay(promptpay);
    setTimeout(() => setCopiedPromptpay(null), 2000);
  };

  const handleShareBill = async () => {
    if (!shareData) {
      toast.error(t('error'));
      return;
    }

    if (isSharing) {
      return; // Prevent multiple clicks
    }

    try {
      setIsSharing(true);
      
      // Check if LIFF is ready and user is logged in
      if (!liffReady) {
        toast.error(t('liffNotReady'));
        return;
      }

      // Wait for LIFF to be fully ready
      const liffFullyReady = await waitForLiffReady();
      if (!liffFullyReady) {
        toast.error(t('liffNotReady'));
        return;
      }

      // Check LIFF environment for debugging
      const envCheck = checkLiffEnvironment();
      console.log('LIFF Environment Check:', envCheck);
      
      if (envCheck.error) {
        console.error('LIFF Environment Error:', envCheck.error);
        if (envCheck.error === 'LIFF not initialized') {
          toast.error(t('liffNotReady'));
        } else {
          toast.error(t('error'));
        }
        return;
      }

      if (!envCheck.isLoggedIn) {
        toast.error(t('userNotLoggedIn'));
        return;
      }

      // Check if any messaging API is available
      if (!envCheck.hasShareTargetPicker && !envCheck.hasSendMessages) {
        toast.error(t('messagingNotAvailable'));
        return;
      }

      // Generate bill message using the utility function
      const messageText = generateBillMessage(
        shareData.orders,
        shareData.people,
        params.id as string,
        shareData.vatEnabled ?? false,
        shareData.vatPercent ?? 7,
        shareData.serviceChargeEnabled ?? false,
        shareData.serviceChargePercent ?? 10
      );

      console.log('Attempting to share bill with message:', messageText);

      // Send message through LIFF
      const result = await sendMessage([
        {
          type: 'text',
          text: messageText
        }
      ]);

      if (result) {
        toast.success(t('billSharedSuccessfully'));
      } else {
        toast.error(t('failedToShareBill'));
      }
    } catch (error) {
      console.error('Error sharing bill:', error);
      toast.error(t('failedToShareBill'));
    } finally {
      setIsSharing(false);
    }
  };

  const handleDeleteBill = async () => {
    if (isDeleting) return; // Prevent duplicate calls
    
    try {
      setIsDeleting(true);
      const response = await fetch(`/kraijai/api/delete?id=${params.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${user?.userId}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete bill');
      }

      toast.success(t('billDeletedSuccessfully'));
      router.push('/kraijai/app');
    } catch (error) {
      console.error('Error deleting bill:', error);
      toast.error(t('failedToDeleteBill'));
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize LIFF and load user data
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    
    const init = async (retryCount = 0) => {
      try {
        console.log('Initializing LIFF, attempt:', retryCount + 1);
        await initLiff();
        
        // Wait a bit for LIFF to fully initialize
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        if (!isLoggedIn()) {
          console.log('User not logged in, attempting to login...');
          // Try to login directly instead of just calling login()
          try {
            await login();
            // After login, get the profile and continue
            const profile = await getProfile();
            if (profile) {
              setUser({
                userId: profile.userId,
                displayName: profile.displayName,
                pictureUrl: profile.pictureUrl,
                statusMessage: profile.statusMessage,
              });
              console.log('User logged in successfully:', profile);
              await updateOrCreateUser(profile);
              
              // Load billId from store only once here
              await loadBillIdFromStore(profile.userId);
            }
          } catch (loginError) {
            console.error('Login failed:', loginError);
            // If login fails, continue without user data
            console.warn('Continuing without user login');
          }
        } else {
          // User is already logged in
          const profile = await getProfile();
          if (profile) {
            setUser({
              userId: profile.userId,
              displayName: profile.displayName,
              pictureUrl: profile.pictureUrl,
              statusMessage: profile.statusMessage,
            });
            console.log('Profile loaded:', profile);
            await updateOrCreateUser(profile);
            
            // Load billId from store only once here
            await loadBillIdFromStore(profile.userId);
          }
        }
        setLiffReady(true);
        console.log('LIFF initialization successful');
      } catch (err) {
        console.error('LIFF init error:', err);
        
        // Retry up to 3 times with exponential backoff
        if (retryCount < 3) {
          console.log(`Retrying LIFF initialization in ${Math.pow(2, retryCount) * 1000}ms...`);
          setTimeout(() => init(retryCount + 1), Math.pow(2, retryCount) * 1000);
          return;
        }
        
        // After 3 retries, continue without LIFF
        console.warn('LIFF initialization failed after 3 attempts, continuing without LIFF');
        setLiffReady(true);
      }
    };
    
    init();
  }, [mounted, setUser, loadBillIdFromStore]);

  useEffect(() => {
    if (!mounted || !params.id || billLoadedRef.current) return;
    
    const loadSharedBill = async () => {
      try {
        // Include authorization header if user is logged in
        const headers: HeadersInit = {};
        if (user?.userId) {
          headers['Authorization'] = `Bearer ${user.userId}`;
        }

        const response = await fetch(`/kraijai/api/share?id=${params.id}`, {
          headers
        });
        if (!response.ok) {
          if (response.status === 404) {
            setError(t('sharedBillNotFound'));
            toast.error(t('sharedBillNotFound'));
          } else if (response.status === 410) {
            setError(t('sharedBillExpired'));
            toast.error(t('sharedBillExpired'));
          } else {
            setError(t('failedToLoadSharedBill'));
            toast.error(t('failedToLoadSharedBill'));
          }
          return;
        }

        const data = await response.json();
        console.log(data);
        
        // Map snake_case database columns to camelCase for frontend
        const mappedData = {
          ...data,
          vatEnabled: data.vat_enabled,
          vatPercent: data.vat_percent,
          serviceChargeEnabled: data.service_charge_enabled,
          serviceChargePercent: data.service_charge_percent
        };
        
        setShareData(mappedData);
        
        // Check if current user is the owner using bill store
        setIsOwner(billId === params.id);
        
        // Mark as loaded to prevent duplicate calls
        billLoadedRef.current = true;
        
        toast.success(t('billLoadedSuccessfully'));
      } catch (error) {
        console.error('Error loading shared bill:', error);
        setError(t('failedToLoadSharedBill'));
        toast.error(t('failedToLoadSharedBill'));
      } finally {
        setLoading(false);
      }
    };

    loadSharedBill();
  }, [params.id, mounted, user?.userId]);

  // Update isOwner when billId changes
  useEffect(() => {
    if (params.id && billId) {
      setIsOwner(billId === params.id);
    }
  }, [billId, params.id]);

  // Show loading state until component is mounted and data is loaded
  if (!mounted || loading || !liffReady) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#FBFFE9] dark:bg-gray-900 dark:text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <p>{t('loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen bg-[#FBFFE9] dark:bg-gray-900">
        <h1 className="text-2xl font-bold text-red-500">{error}</h1>
        <Link 
          href="/" 
          className="mt-4 text-blue-500 hover:underline"
        >
          {t('createNewBillFromError')}
        </Link>
      </div>
    );
  }

  if (!shareData) {
    return (
      <div className="max-w-lg mx-auto p-4 font-mono bg-[#FBFFE9] dark:bg-gray-900 dark:text-white">
        <h1 className="text-3xl font-bold mb-6 text-center bg-white/80 dark:bg-[#FBFFE9] p-4 border-4 border-black rounded-md shadow-[8px_8px_0px_0px_black] dark:shadow-[8px_8px_0px_0px_white] text-black">
          {t('billNotFound')}
        </h1>
        <div className="text-center">
          <Link 
            href="/" 
            className="inline-block bg-[#829aff] text-white px-6 py-2 border-2 border-black rounded-md shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_black] dark:hover:shadow-[2px_2px_0px_0px_white] transition-all"
          >
            {t('createNewBillFromError')}
          </Link>
        </div>
      </div>
    );
  }

  const totalAmount = calculateTotalAmount(shareData.orders);
  const peopleWithCalculatedValues = shareData.people.map((person: Person) => {
    const calculations = calculatePersonBalanceWithCharges(
      person.name, 
      shareData.orders, 
      shareData.vatEnabled ?? false, 
      shareData.vatPercent ?? 7, 
      shareData.serviceChargeEnabled ?? false, 
      shareData.serviceChargePercent ?? 10
    );
    return {
      name: person.name,
      paid: calculations.paid,
      owes: calculations.owes,
      balance: calculations.balance,
      promptpay: person.promptpay
    };
  });

  // Calculate totals with charges
  const subtotal = shareData.orders.reduce((sum, order) => sum + order.value, 0);
  const serviceChargeAmount = calculateServiceChargeAmount(
    subtotal, 
    shareData.serviceChargeEnabled ?? false, 
    shareData.serviceChargePercent ?? 10
  );
  const vatAmount = calculateVatAmount(
    subtotal, 
    shareData.vatEnabled ?? false, 
    shareData.vatPercent ?? 7, 
    serviceChargeAmount
  );
  const totalWithCharges = calculateTotalWithCharges(
    subtotal,
    shareData.vatEnabled ?? false,
    shareData.vatPercent ?? 7,
    shareData.serviceChargeEnabled ?? false,
    shareData.serviceChargePercent ?? 10
  );

  return (
    <div className="w-full max-w-[1200px] mx-auto p-4 md:p-8 font-mono bg-[#FBFFE9] dark:bg-gray-900 dark:text-white">
      <LanguageSwitcher />
      <h1 className="text-2xl md:text-3xl font-bold mb-6 text-center bg-white/80 dark:bg-[#FBFFE9] p-4 border-4 border-black rounded-md shadow-[8px_8px_0px_0px_black] dark:shadow-[8px_8px_0px_0px_white] text-black">
        {t('billSummary')}
      </h1>

      {/* Payment Information */}
      {/* {!!shareData?.payment_info && (
        <div className="mb-6 bg-slate-400 dark:bg-slate-700 p-4 border-4 border-black rounded-md shadow-[8px_8px_0px_0px_black] dark:shadow-[8px_8px_0px_0px_white]">
          <h2 className="font-bold text-xl mb-4">Payment Information</h2>
          {shareData.payment_info?.fullName && (
            <p><strong>Full Name:</strong> {shareData.payment_info?.fullName}</p>
          )}
          {shareData.payment_info?.accountName && (
            <p><strong>Account Name:</strong> {shareData.payment_info?.accountName}</p>
          )}
          {shareData.payment_info?.bankName && (
            <p><strong>Bank Name:</strong> {shareData.payment_info?.bankName}</p>
          )}
          {shareData.payment_info?.promptpay && (
            <p><strong>Promptpay:</strong> {shareData.payment_info?.promptpay}</p>
          )}
        </div>
      )} */}

      {/* Orders List */}
      <div className="mb-6">
        <h2 className="font-bold text-xl mb-4">{t('orders')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm md:text-base">
            <thead>
              <tr className="bg-white/80 dark:bg-[#FBFFE9] text-black">
                <th className="p-2 md:p-3 text-left border-2 border-black">#</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">{t('item')}</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">{t('amount')} ({t('thb')})</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">{t('paidBy')}</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">{t('splitBetween')}</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">{t('perPerson')} {t('thb')}</th>
              </tr>
            </thead>
            <tbody>
              {shareData.orders.map((order: Order, index: number) => (
                <tr key={index} className="bg-white/80 dark:bg-[#FBFFE9] hover:bg-white/90 dark:hover:bg-[#FBFFE9]/90 text-black">
                  <td className="p-2 md:p-3 border-2 border-black">{index + 1}</td>
                  <td className="p-2 md:p-3 border-2 border-black font-bold">{order.name}</td>
                  <td className="p-2 md:p-3 border-2 border-black">{formatNumber(order.value)}</td>
                  <td className="p-2 md:p-3 border-2 border-black">{order.payer}</td>
                  <td className="p-2 md:p-3 border-2 border-black">{order.selectedPeople.join(', ')}</td>
                  <td className="p-2 md:p-3 border-2 border-black">{formatNumber(order.value / order.selectedPeople.length)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-white/80 dark:bg-[#FBFFE9] p-4 md:p-6 border-4 border-black rounded-md shadow-[8px_8px_0px_0px_black] dark:shadow-[8px_8px_0px_0px_white] text-black">
        <h2 className="font-bold text-xl mb-4">{t('finalSummary')}</h2>
        
        {/* Bill Totals - Mobile Optimized */}
        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-black">
          <h3 className="font-bold text-lg mb-3 text-center">💰 {t('billTotals')}</h3>
          <div className="space-y-2 text-sm md:text-base">
            <div className="flex justify-between items-center py-1 border-b border-gray-300">
              <span>{t('subtotal')}</span>
              <span className="font-bold">{formatNumber(subtotal)} {t('thb')}</span>
            </div>
            {shareData.serviceChargeEnabled && (
              <div className="flex justify-between items-center py-1 border-b border-gray-300">
                <span>{t('serviceCharge')} ({shareData.serviceChargePercent}%):</span>
                <span>{formatNumber(serviceChargeAmount)} {t('thb')}</span>
              </div>
            )}
            {shareData.vatEnabled && (
              <div className="flex justify-between items-center py-1 border-b border-gray-300">
                <span>{t('vat')} ({shareData.vatPercent}%):</span>
                <span>{formatNumber(vatAmount)} {t('thb')}</span>
              </div>
            )}
            <div className="flex justify-between items-center py-2 bg-blue-50 dark:bg-blue-900/20 rounded px-2">
              <span className="font-bold text-lg">{t('total')}:</span>
              <span className="font-bold text-lg text-blue-600 dark:text-blue-400">{formatNumber(totalWithCharges)} {t('thb')}</span>
            </div>
          </div>
        </div>

        {/* Individual Balances - Mobile Optimized with Search */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
            <h3 className="font-bold text-lg">👥 {t('individualBalances')}</h3>
            <div className="relative">
              <input
                type="text"
                placeholder={t('searchPeople')}
                className="w-full sm:w-48 px-3 py-2 text-sm border-2 border-black rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                onChange={(e) => {
                  const searchTerm = e.target.value.toLowerCase();
                  const personElements = document.querySelectorAll('[data-person-name]');
                  personElements.forEach((el) => {
                    const personName = el.getAttribute('data-person-name')?.toLowerCase() || '';
                    if (personName.includes(searchTerm)) {
                      (el as HTMLElement).style.display = 'block';
                    } else {
                      (el as HTMLElement).style.display = 'none';
                    }
                  });
                }}
              />
              <svg className="absolute right-2 top-2.5 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          <div className="grid gap-3">
            {peopleWithCalculatedValues.map((person: Person) => {
              const { paid, owes, vatAmount, serviceChargeAmount, totalOwes, balance } = calculatePersonBalanceWithCharges(
                person.name, 
                shareData.orders, 
                shareData.vatEnabled ?? false, 
                shareData.vatPercent ?? 7, 
                shareData.serviceChargeEnabled ?? false, 
                shareData.serviceChargePercent ?? 10
              );
              
              return (
                <div 
                  key={person.name} 
                  data-person-name={person.name}
                  className="bg-white dark:bg-gray-800 p-4 rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all"
                >
                  {/* Person Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3">
                    <h4 className="font-bold text-lg text-blue-600 dark:text-blue-400">{person.name}</h4>
                    <div className={`px-3 py-1 rounded-full text-sm font-bold ${
                      balance >= 0 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                        : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                    }`}>
                      {balance >= 0 ? `💰 ${t('toReceive')}` : `💸 ${t('toPay')}`}
                    </div>
                  </div>

                  {/* PromptPay Section */}
                  {person.promptpay && (
                    <div className="mb-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-700">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{t('promptpay')}: {person.promptpay}</span>
                        <button
                          onClick={() => handleCopyPromptpay(person.promptpay!)}
                          className="p-1 rounded hover:bg-yellow-200 dark:hover:bg-yellow-800 transition-colors"
                          title={t('copyPromptpay')}
                        >
                          {copiedPromptpay === person.promptpay ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                              <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Financial Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span>{t('paid')}</span>
                        <span className="font-medium text-green-600 dark:text-green-400">{formatNumber(paid)} {t('thb')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{t('owes')}</span>
                        <span className="font-medium text-red-600 dark:text-red-400">{formatNumber(owes)} {t('thb')}</span>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      {shareData.serviceChargeEnabled && (
                        <div className="flex justify-between">
                          <span>{t('serviceCharge')}</span>
                          <span className="font-medium">{formatNumber(serviceChargeAmount)} {t('thb')}</span>
                        </div>
                      )}
                      {shareData.vatEnabled && (
                        <div className="flex justify-between">
                          <span>{t('vat')}</span>
                          <span className="font-medium">{formatNumber(vatAmount)} {t('thb')}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold">
                        <span>{t('totalOwes')}</span>
                        <span className="text-red-600 dark:text-red-400">{formatNumber(totalOwes)} {t('thb')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Final Balance */}
                  <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700 rounded border-2 border-black">
                    <div className="text-center">
                      <span className="text-sm font-medium">{t('finalBalance')}</span>
                      <div className={`text-xl font-bold ${balance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {formatNumber(balance)} {t('thb')}
                      </div>
                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        {balance >= 0 ? t('thisPersonShouldReceiveMoney') : t('thisPersonShouldPayMoney')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment Instructions - Mobile Optimized */}
        <div className="mt-6">
          <h3 className="font-bold text-lg mb-3">💸 {t('paymentInstructions')}</h3>
          {(() => {
            const paymentDetails = calculatePaymentDetails(
              shareData.people, 
              shareData.orders, 
              shareData.vatEnabled ?? false, 
              shareData.vatPercent ?? 7, 
              shareData.serviceChargeEnabled ?? false, 
              shareData.serviceChargePercent ?? 10
            );
            if (paymentDetails.length === 0) {
              return (
                <div className="text-center p-6 bg-green-50 dark:bg-green-900/20 rounded-lg border-2 border-green-200 dark:border-green-700">
                  <div className="text-4xl mb-2">✅</div>
                  <p className="font-bold text-green-800 dark:text-green-200 text-lg">{t('allPaymentsSettled')}</p>
                  <p className="text-sm text-green-600 dark:text-green-300">{t('noMoneyTransfersNeeded')}</p>
                </div>
              );
            }
            return (
              <div className="space-y-3">
                {paymentDetails.map((payment, index) => (
                  <div key={index} className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 p-4 rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{t('payment')} #{index + 1}</span>
                      <span className="text-xs bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded-full">{t('required')}</span>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-2 mb-2">
                        <span className="font-bold text-lg">{payment.from}</span>
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                        <span className="font-bold text-lg">{payment.to}</span>
                      </div>
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {formatNumber(payment.amount)} {t('thb')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      <div className="mt-4 text-sm text-center text-gray-500 dark:text-gray-400">
        {t('generatedOn')}: {new Date(shareData.updated_at).toISOString().replace('T', ' ').slice(0, 19)}
      </div>

      {/* Action Buttons */}
      <div className="mt-6">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 max-w-2xl mx-auto">
          <button
            onClick={() => router.back()}
            className="bg-gray-500 text-white px-3 py-3 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-sm font-mono flex items-center justify-center"
            title={t('goBack')}
          >
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
          </button>
          
          {mounted && isOwner && (
            <>
              <Link 
                href={`${BASE_URL}/?id=${params.id}`}
                className="bg-green-500 text-white px-3 py-3 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-sm font-mono flex items-center justify-center"
                title={t('editBill')}
              >
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
              </Link>
              <button
                onClick={handleShareBill}
                disabled={isSharing}
                className="bg-purple-500 text-white px-3 py-3 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-sm font-mono flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('shareBill')}
              >
                {isSharing ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                  </svg>
                )}
              </button>
              <button
                onClick={() => setShowDeleteConfirmModal(true)}
                className="bg-red-500 text-white px-3 py-3 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-sm font-mono flex items-center justify-center"
                title={t('deleteBill')}
              >
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </>
          )}
          
          {(!mounted || !isOwner) && (
            <button
              onClick={handleShareBill}
              disabled={isSharing}
              className="bg-purple-500 text-white px-3 py-3 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-sm font-mono flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              title={t('shareBill')}
            >
              {isSharing ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                </svg>
              )}
            </button>
          )}
          
          <Link 
            href="/" 
            className="bg-[#829aff] text-white px-3 py-3 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-sm font-mono flex items-center justify-center"
            title={t('createNewBill')}
          >
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
          </Link>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4 text-red-600">🗑️ {t('deleteBill')}</h2>
            <p className="mb-4">{t('deleteBillConfirm')}</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDeleteConfirmModal(false)}
                className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleDeleteBill}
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