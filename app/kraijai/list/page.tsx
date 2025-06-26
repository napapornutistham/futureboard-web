"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '../../store/user.store';
import { initLiff, isLoggedIn, login, getProfile } from '@/app/service/liff.service';
import { updateOrCreateUser } from '@/app/service/user.service';
import { getAllBillSessions, cleanupDuplicateSessionsForUser } from '@/app/service/bill.service';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

interface BillSession {
  bill_id: string;
  is_active: boolean;
  created_at: string;
}

interface SharedBill {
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
  timestamp?: string;
}

interface BillWithData extends BillSession {
  billData?: SharedBill;
}

export default function KraiJaiList() {
  const router = useRouter();
  const [liffReady, setLiffReady] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [bills, setBills] = useState<BillWithData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Use user store instead of local state
  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);

  // Add state for delete confirmation
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [billToDelete, setBillToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const initializeApp = useCallback(async () => {
    if (isInitialized) {
      console.log('App already initialized, skipping...');
      return;
    }
    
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
          router.replace('/kraijai');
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
          
          await loadUserBills(profile.userId);
        }
      }
      
      console.log('App initialization completed successfully');
      setLiffReady(true);
      setIsInitialized(true);
    } catch (error) {
      console.error('Error during app initialization:', error);
      toast.error('Failed to initialize app');
      router.replace('/kraijai');
    }
  }, [isInitialized, router, setUser]);

  const loadUserBills = useCallback(async (lineUserId: string) => {
    try {
      setLoading(true);
      
      // Get all bill sessions for the user
      const billSessions = await getAllBillSessions(lineUserId);
      
      if (!billSessions) {
        setBills([]);
        return;
      }

      // Fetch bill data for each session
      const billsWithData: BillWithData[] = [];
      
      for (const session of billSessions) {
        try {
          const { data: billData, error } = await supabase
            .from('shared_bills')
            .select('*')
            .eq('id', session.bill_id)
            .single();

          if (error) {
            console.error(`Error fetching bill ${session.bill_id}:`, error);
            // Add session without data
            billsWithData.push(session);
          } else {
            // Add session with data
            billsWithData.push({
              ...session,
              billData
            });
          }
        } catch (error) {
          console.error(`Error fetching bill ${session.bill_id}:`, error);
          billsWithData.push(session);
        }
      }

      setBills(billsWithData);
    } catch (error) {
      console.error('Error loading user bills:', error);
      toast.error('Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initializeApp();
  }, [initializeApp]);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const calculateTotalAmount = (orders: any[]) => {
    return orders.reduce((sum, order) => sum + (order.value || 0), 0);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleOpenBill = (billId: string) => {
    router.push(`/kraijai/share/${billId}`);
  };

  const handleEditBill = (billId: string) => {
    router.push(`/kraijai/app?id=${billId}`);
  };

  const handleShareBill = (billId: string) => {
    // Copy the share URL to clipboard
    const shareUrl = `${window.location.origin}/kraijai/share/${billId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast.success('Share link copied to clipboard!');
    }).catch(() => {
      toast.error('Failed to copy share link');
    });
  };

  const handleDeleteBill = async (billId: string) => {
    if (isDeleting) return; // Prevent duplicate calls
    
    try {
      setIsDeleting(true);
      const response = await fetch(`/kraijai/api/delete?id=${billId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${user?.userId}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete bill');
      }

      // Remove the bill from the local state
      setBills(prevBills => prevBills.filter(bill => bill.bill_id !== billId));
      setShowDeleteConfirmModal(false);
      setBillToDelete(null);

      toast.success('Bill deleted successfully!');
    } catch (error) {
      console.error('Error deleting bill:', error);
      toast.error('Failed to delete bill');
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDeleteBill = (billId: string) => {
    setBillToDelete(billId);
    setShowDeleteConfirmModal(true);
  };

  // Check if user is not logged in - same logic as app page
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
    <div className="min-h-screen bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
      <div className="max-w-6xl mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl md:text-4xl font-bold font-mono">My Bills</h1>
            <Link
              href="/kraijai/app"
              className="bg-[#829aff] text-white px-4 py-2 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono"
            >
              Create New Bill
            </Link>
          </div>
          
          {user && (
            <div className="flex items-center space-x-4 bg-white/80 dark:bg-gray-800 p-4 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black]">
              {user.pictureUrl && (
                <img 
                  src={user.pictureUrl} 
                  alt={user.displayName}
                  className="w-12 h-12 rounded-full border-2 border-black"
                />
              )}
              <div>
                <h2 className="font-bold text-lg">{user.displayName}</h2>
                {user.statusMessage && (
                  <p className="text-sm text-gray-600 dark:text-gray-300">{user.statusMessage}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bills List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
            <span className="text-xl font-mono">Loading bills...</span>
          </div>
        ) : bills.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-white/80 dark:bg-gray-800 p-8 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black]">
              <h3 className="text-2xl font-bold mb-4">No bills found</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                You haven't created any bills yet. Start by creating your first bill!
              </p>
              <Link
                href="/kraijai/app"
                className="bg-[#829aff] text-white px-6 py-3 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono"
              >
                Create Your First Bill
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {bills.map((bill) => (
              <div 
                key={bill.bill_id} 
                className="bg-white/80 dark:bg-gray-800 p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all"
              >
                {/* Bill Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-mono text-gray-600 dark:text-gray-300">
                      {bill.is_active ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Inactive
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500 font-mono">
                    {formatDate(bill.created_at)}
                  </span>
                </div>

                {/* Bill Content */}
                {bill.billData ? (
                  <>
                    <h3 className="font-bold text-lg mb-3 font-mono">
                      Bill #{bill.bill_id.slice(0, 8)}...
                    </h3>
                    
                    <div className="space-y-3 mb-4">
                      <div className="flex justify-between text-sm">
                        <span>People:</span>
                        <span className="font-bold">{bill.billData.people.length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Orders:</span>
                        <span className="font-bold">{bill.billData.orders.length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Total:</span>
                        <span className="font-bold text-lg">
                          {formatNumber(calculateTotalAmount(bill.billData.orders))} THB
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <button
                        onClick={() => handleOpenBill(bill.bill_id)}
                        className="bg-[#829aff] text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="View Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                          <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleEditBill(bill.bill_id)}
                        className="bg-green-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Edit Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleShareBill(bill.bill_id)}
                        className="bg-purple-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Share Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => confirmDeleteBill(bill.bill_id)}
                        className="bg-red-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Delete Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="font-bold text-lg mb-3 font-mono">
                      Bill #{bill.bill_id.slice(0, 8)}...
                    </h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
                      Bill data not available
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <button
                        onClick={() => handleOpenBill(bill.bill_id)}
                        className="bg-[#829aff] text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="View Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                          <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleEditBill(bill.bill_id)}
                        className="bg-green-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Edit Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleShareBill(bill.bill_id)}
                        className="bg-purple-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Share Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => confirmDeleteBill(bill.bill_id)}
                        className="bg-red-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Delete Bill"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center">
          <Link
            href="/kraijai"
            className="text-[#829aff] hover:underline font-mono"
          >
            ← Back to KraiJai
          </Link>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmModal && billToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-gray-800 p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4 text-red-600">🗑️ Delete Bill</h2>
            <p className="mb-4">Are you sure you want to delete this bill? This action cannot be undone and will permanently remove all bill data.</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setShowDeleteConfirmModal(false);
                  setBillToDelete(null);
                }}
                className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all duration-150 ease-in-out"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteBill(billToDelete)}
                disabled={isDeleting}
                className="bg-red-500 text-white px-6 py-2 font-mono border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all duration-150 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Deleting...' : 'Delete Bill'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 