"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [bills, setBills] = useState<BillWithData[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{
    userId: string;
    displayName: string;
    pictureUrl: string;
    statusMessage: string;
  } | null>(null);

  // Add state for delete confirmation
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [billToDelete, setBillToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const checkLiff = useCallback(async () => {
    if (!isClient) return;
    
    try {
      await initLiff();
      if (isLoggedIn()) {
        setLoggedIn(true);
        const profile = await getProfile();
        if (profile) {
          setUser({
            userId: profile.userId,
            displayName: profile.displayName || '',
            pictureUrl: profile.pictureUrl || '',
            statusMessage: profile.statusMessage || '',
          });
          await updateOrCreateUser(profile);
          
          // Clean up any existing duplicate sessions for this user
          await cleanupDuplicateSessionsForUser(profile.userId);
          
          await loadUserBills(profile.userId);
        }
      } else {
        setLoggedIn(false);
        router.replace('/kraijai');
      }
    } catch (err) {
      console.error('LIFF init error:', err);
      setLoggedIn(false);
      router.replace('/kraijai');
    } finally {
      setChecking(false);
    }
  }, [isClient]);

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
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient) {
      checkLiff();
    }
  }, [checkLiff, isClient]);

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

  if (!isClient || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <span className="text-xl font-mono">Loading...</span>
        </div>
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFFE9] text-gray-800 dark:bg-gray-900 dark:text-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#829aff] mx-auto mb-4"></div>
          <span className="text-xl font-mono">Redirecting to login...</span>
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
                        <span className="hidden sm:inline">View</span>
                        <span className="sm:hidden">👁️</span>
                      </button>
                      <button
                        onClick={() => handleEditBill(bill.bill_id)}
                        className="bg-green-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Edit Bill"
                      >
                        <span className="hidden sm:inline">Edit</span>
                        <span className="sm:hidden">✏️</span>
                      </button>
                      <button
                        onClick={() => handleShareBill(bill.bill_id)}
                        className="bg-purple-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Share Bill"
                      >
                        <span className="hidden sm:inline">Share</span>
                        <span className="sm:hidden">📤</span>
                      </button>
                      <button
                        onClick={() => confirmDeleteBill(bill.bill_id)}
                        className="bg-red-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Delete Bill"
                      >
                        <span className="hidden sm:inline">Delete</span>
                        <span className="sm:hidden">🗑️</span>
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
                        <span className="hidden sm:inline">View</span>
                        <span className="sm:hidden">👁️</span>
                      </button>
                      <button
                        onClick={() => handleEditBill(bill.bill_id)}
                        className="bg-green-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Edit Bill"
                      >
                        <span className="hidden sm:inline">Edit</span>
                        <span className="sm:hidden">✏️</span>
                      </button>
                      <button
                        onClick={() => handleShareBill(bill.bill_id)}
                        className="bg-purple-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Share Bill"
                      >
                        <span className="hidden sm:inline">Share</span>
                        <span className="sm:hidden">📤</span>
                      </button>
                      <button
                        onClick={() => confirmDeleteBill(bill.bill_id)}
                        className="bg-red-500 text-white px-2 py-2 rounded border border-black shadow-[2px_2px_0px_0px_black] hover:shadow-[4px_4px_0px_0px_black] transition-all text-xs sm:text-sm font-mono flex items-center justify-center"
                        title="Delete Bill"
                      >
                        <span className="hidden sm:inline">Delete</span>
                        <span className="sm:hidden">🗑️</span>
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