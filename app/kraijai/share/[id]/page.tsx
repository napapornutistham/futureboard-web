"use client";

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { useBillStore } from '@/app/store/bill.store';
import { useUserStore } from '@/app/store/user.store';
import { initLiff, isLoggedIn, login, getProfile, sendMessage, checkLiffEnvironment, waitForLiffReady } from '@/app/service/liff.service';
import { updateOrCreateUser } from '@/app/service/user.service';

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
}

interface PaymentDetail {
  from: string;
  to: string;
  amount: number;
}

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0
  }).format(Math.round(num));
};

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

function calculatePaymentDetails(people: Person[]): PaymentDetail[] {
  const payments: PaymentDetail[] = [];
  const sortedPeople = [...people].sort((a, b) => b.balance - a.balance);
  
  let i = 0;
  let j = sortedPeople.length - 1;
  
  while (i < j) {
    const creditor = sortedPeople[i];
    const debtor = sortedPeople[j];
    
    if (creditor.balance <= 0 || debtor.balance >= 0) break;
    
    const amount = Math.min(creditor.balance, -debtor.balance);
    
    if (amount > 0) {
      payments.push({
        from: debtor.name,
        to: creditor.name,
        amount
      });
    }
    
    creditor.balance -= amount;
    debtor.balance += amount;
    
    if (creditor.balance === 0) i++;
    if (debtor.balance === 0) j--;
  }
  
  return payments;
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
      toast.error('No bill data available to share');
      return;
    }

    if (isSharing) {
      return; // Prevent multiple clicks
    }

    try {
      setIsSharing(true);
      
      // Check if LIFF is ready and user is logged in
      if (!liffReady) {
        toast.error('LIFF is not ready. Please wait a moment and try again.');
        return;
      }

      // Wait for LIFF to be fully ready
      const liffFullyReady = await waitForLiffReady();
      if (!liffFullyReady) {
        toast.error('LIFF is not ready. Please wait a moment and try again.');
        return;
      }

      // Check LIFF environment for debugging
      const envCheck = checkLiffEnvironment();
      console.log('LIFF Environment Check:', envCheck);
      
      if (envCheck.error) {
        console.error('LIFF Environment Error:', envCheck.error);
        if (envCheck.error === 'LIFF not initialized') {
          toast.error('LIFF is not ready. Please wait a moment and try again.');
        } else {
          toast.error('LIFF environment error. Please try again.');
        }
        return;
      }

      if (!envCheck.isLoggedIn) {
        toast.error('User not logged in. Please log in and try again.');
        return;
      }

      // Check if any messaging API is available
      if (!envCheck.hasShareTargetPicker && !envCheck.hasSendMessages) {
        toast.error('Messaging is not available in this environment. Please try in the LINE app or browser.');
        return;
      }

      // Calculate bill summary
      const totalAmount = calculateTotalAmount(shareData.orders);
      const peopleWithCalculatedValues = shareData.people.map((person: Person) => {
        const calculations = calculatePersonalSummary(person.name, shareData.orders);
        return {
          name: person.name,
          paid: calculations.paid,
          owes: calculations.owes,
          balance: calculations.balance
        };
      });

      const paymentDetails = calculatePaymentDetails(peopleWithCalculatedValues);

      // Create message content
      let messageText = `🍽️ Bill Summary\n\n`;
      messageText += `Total Amount: ${formatNumber(totalAmount)} THB\n`;
      messageText += `Number of Orders: ${shareData.orders.length}\n`;
      messageText += `Number of People: ${shareData.people.length}\n\n`;

      messageText += `📋 Orders:\n`;
      shareData.orders.forEach((order: Order, index: number) => {
        messageText += `${index + 1}. ${order.name} - ${formatNumber(order.value)} THB\n`;
        messageText += `   Split between: ${order.selectedPeople.join(', ')}\n`;
        messageText += `   Paid by: ${order.payer}\n\n`;
      });

      messageText += `💰 Individual Balances:\n`;
      peopleWithCalculatedValues.forEach(person => {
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

      messageText += `\n📱 View full bill: ${window.location.origin}/kraijai/share/${params.id}`;

      console.log('Attempting to share bill with message:', messageText);

      // Send message through LIFF
      const result = await sendMessage([
        {
          type: 'text',
          text: messageText
        }
      ]);

      if (result) {
        toast.success('Bill shared successfully! Check your LINE chat.');
      } else {
        toast.error('Failed to share bill. Please try again.');
      }
    } catch (error) {
      console.error('Error sharing bill:', error);
      toast.error('Failed to share bill. Please try again.');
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

      toast.success('Bill deleted successfully!');
      router.push('/kraijai/app');
    } catch (error) {
      console.error('Error deleting bill:', error);
      toast.error('Failed to delete bill');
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
          console.log('User not logged in, redirecting to login');
          // Store the current URL as the intended destination
          const currentUrl = window.location.pathname + window.location.search;
          sessionStorage.setItem('intendedDestination', currentUrl);
          login();
          return;
        }
        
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
            setError('Shared bill not found');
            toast.error('Shared bill not found');
          } else if (response.status === 410) {
            setError('This shared bill has expired');
            toast.error('This shared bill has expired');
          } else {
            setError('Failed to load shared bill');
            toast.error('Failed to load shared bill');
          }
          return;
        }

        const data = await response.json();
        console.log(data);
        setShareData(data);
        
        // Check if current user is the owner using bill store
        setIsOwner(billId === params.id);
        
        // Mark as loaded to prevent duplicate calls
        billLoadedRef.current = true;
        
        toast.success('Bill loaded successfully');
      } catch (error) {
        console.error('Error loading shared bill:', error);
        setError('Failed to load shared bill');
        toast.error('Failed to load shared bill');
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
          <p>Loading...</p>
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
          Create New Bill
        </Link>
      </div>
    );
  }

  if (!shareData) {
    return (
      <div className="max-w-lg mx-auto p-4 font-mono bg-[#FBFFE9] dark:bg-gray-900 dark:text-white">
        <h1 className="text-3xl font-bold mb-6 text-center bg-white/80 dark:bg-[#FBFFE9] p-4 border-4 border-black rounded-md shadow-[8px_8px_0px_0px_black] dark:shadow-[8px_8px_0px_0px_white] text-black">
          Bill Not Found
        </h1>
        <div className="text-center">
          <Link 
            href="/" 
            className="inline-block bg-[#829aff] text-white px-6 py-2 border-2 border-black rounded-md shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_black] dark:hover:shadow-[2px_2px_0px_0px_white] transition-all"
          >
            Create New Bill
          </Link>
        </div>
      </div>
    );
  }

  const totalAmount = calculateTotalAmount(shareData.orders);
  const peopleWithCalculatedValues = shareData.people.map((person: Person) => {
    const calculations = calculatePersonalSummary(person.name, shareData.orders);
    return {
      name: person.name,
      paid: calculations.paid,
      owes: calculations.owes,
      balance: calculations.balance,
      promptpay: person.promptpay
    };
  });

  return (
    <div className="w-full max-w-[1200px] mx-auto p-4 md:p-8 font-mono bg-[#FBFFE9] dark:bg-gray-900 dark:text-white">
      <h1 className="text-2xl md:text-3xl font-bold mb-6 text-center bg-white/80 dark:bg-[#FBFFE9] p-4 border-4 border-black rounded-md shadow-[8px_8px_0px_0px_black] dark:shadow-[8px_8px_0px_0px_white] text-black">
        Bill Summary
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
        <h2 className="font-bold text-xl mb-4">Orders</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm md:text-base">
            <thead>
              <tr className="bg-white/80 dark:bg-[#FBFFE9] text-black">
                <th className="p-2 md:p-3 text-left border-2 border-black">#</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">Item</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">Amount (THB)</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">Paid by</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">Split between</th>
                <th className="p-2 md:p-3 text-left border-2 border-black">Per person THB</th>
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
        <h2 className="font-bold text-xl mb-4">Final Summary</h2>
        <p className="font-bold text-lg border-b-2 border-black pb-2 mb-4">
          Total Bill: {formatNumber(totalAmount)} THB
        </p>
        
        <div className="space-y-4">
          {peopleWithCalculatedValues.map((person: Person) => (
            <div key={person.name} className="border-b border-black py-2">
              <p className="font-bold">{person.name}</p>
              {person.promptpay && (
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <span>PromptPay: {person.promptpay}</span>
                  <button
                    onClick={() => handleCopyPromptpay(person.promptpay!)}
                    className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    title="Copy PromptPay number"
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
              )}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <p>Paid: {formatNumber(person.paid)} THB</p>
                <p>Owes: {formatNumber(person.owes)} THB</p>
              </div>
              <p className={`font-bold ${person.balance >= 0 ? 'text-green-900 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                Balance: {formatNumber(person.balance)} THB
                ({person.balance >= 0 ? 'to receive' : 'to pay'})
              </p>
            </div>
          ))}
        </div>

        {/* Payment Instructions */}
        <div className="mt-6">
          <h3 className="font-bold text-lg mb-3">Payment Instructions</h3>
          {(() => {
            const paymentDetails = calculatePaymentDetails([...peopleWithCalculatedValues]);
            if (paymentDetails.length === 0) {
              return <p className="font-bold text-blue-800 dark:text-blue-400">All payments are settled!</p>;
            }
            return (
              <div className="space-y-2">
                {paymentDetails.map((payment, index) => (
                  <div key={index} className="bg-white/80 dark:bg-[#FBFFE9] p-3 rounded-md border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] text-black">
                    <p className="font-bold">
                      {payment.from} should pay {payment.to}
                    </p>
                    <p className="text-lg">
                      Amount: {formatNumber(payment.amount)} THB
                    </p>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      <div className="mt-4 text-sm text-center text-gray-500 dark:text-gray-400">
        Generated on: {new Date(shareData.updated_at).toISOString().replace('T', ' ').slice(0, 19)}
      </div>

      {/* Action Buttons */}
      <div className="mt-6">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 max-w-2xl mx-auto">
          <button
            onClick={() => router.back()}
            className="bg-gray-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
            title="Go Back"
          >
            <span className="hidden sm:inline">Back</span>
            <span className="sm:hidden">←</span>
          </button>
          
          {mounted && isOwner && (
            <>
              <Link 
                href={`${BASE_URL}/?id=${params.id}`}
                className="bg-green-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                title="Edit Bill"
              >
                <span className="hidden sm:inline">Edit</span>
                <span className="sm:hidden">✏️</span>
              </Link>
              <button
                onClick={handleShareBill}
                disabled={isSharing}
                className="bg-purple-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                title="Share Bill"
              >
                {isSharing ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <>
                    <span className="hidden sm:inline">Share</span>
                    <span className="sm:hidden">📤</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setShowDeleteConfirmModal(true)}
                className="bg-red-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                title="Delete Bill"
              >
                <span className="hidden sm:inline">Delete</span>
                <span className="sm:hidden">🗑️</span>
              </button>
            </>
          )}
          
          {(!mounted || !isOwner) && (
            <button
              onClick={handleShareBill}
              disabled={isSharing}
              className="bg-purple-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              title="Share Bill"
            >
              {isSharing ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <>
                  <span className="hidden sm:inline">Share</span>
                  <span className="sm:hidden">📤</span>
                </>
              )}
            </button>
          )}
          
          <Link 
            href="/" 
            className="bg-[#829aff] text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
            title="Create New Bill"
          >
            <span className="hidden sm:inline">New</span>
            <span className="sm:hidden">➕</span>
          </Link>
        </div>
      </div>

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