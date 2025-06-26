"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { initLiff, isLoggedIn, login, getProfile } from '@/app/service/liff.service';
import Link from 'next/link';
import { ArrowLeft, Users, Clock, Sparkles } from 'lucide-react';

export default function GroupBillComingSoon() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isClient, setIsClient] = useState(false);

  const checkLiff = useCallback(async () => {
    if (!isClient) return;
    
    try {
      await initLiff();
      if (!isLoggedIn()) {
        console.log('User not logged in, attempting to login...');
        // Try to login directly instead of redirecting
        try {
          await login();
          // After login, check if user is now logged in
          if (isLoggedIn()) {
            setLoggedIn(true);
          } else {
            setLoggedIn(false);
            router.replace('/kraijai');
          }
        } catch (loginError) {
          console.error('Login failed:', loginError);
          setLoggedIn(false);
          router.replace('/kraijai');
        }
      } else {
        setLoggedIn(true);
      }
    } catch (err) {
      setLoggedIn(false);
      router.replace('/kraijai');
      console.error('LIFF init error:', err);
    } finally {
      setChecking(false);
    }
  }, [router, isClient]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient) {
      checkLiff();
    }
  }, [checkLiff, isClient]);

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
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        {/* Header with back button */}
        <div className="mb-8">
          <Link
            href="/kraijai/app"
            className="inline-flex items-center gap-2 text-[#829aff] hover:text-[#6b7cff] transition-colors font-mono mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to KraiJai
          </Link>
          
          <h1 className="text-3xl md:text-4xl font-bold font-mono mb-2">Group Bill</h1>
          <p className="text-gray-600 dark:text-gray-300 font-mono">
            Split bills with multiple people effortlessly
          </p>
        </div>

        {/* Main coming soon content */}
        <div className="bg-white/80 dark:bg-gray-800 p-8 md:p-12 rounded-lg border-2 border-black shadow-[8px_8px_0px_0px_black] dark:shadow-[8px_8px_0px_0px_white] mb-8">
          <div className="text-center">
            {/* Icon */}
            <div className="mb-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-[#829aff] to-[#6b7cff] rounded-full shadow-lg">
                <Users className="w-10 h-10 text-white" />
              </div>
            </div>

            {/* Coming Soon Badge */}
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-4 py-2 rounded-full font-bold text-sm mb-6 shadow-lg">
              <Clock className="w-4 h-4" />
              Coming Soon
            </div>

            {/* Title */}
            <h2 className="text-2xl md:text-3xl font-bold mb-4 font-mono">
              Group Bill Feature
            </h2>

            {/* Description */}
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto leading-relaxed">
              We're working hard to bring you the ultimate group bill splitting experience. 
              Split expenses with friends, family, or colleagues with just a few taps.
            </p>

            {/* Features preview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-[#FBFFE9] dark:bg-gray-700 p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
                <div className="w-12 h-12 bg-[#829aff] rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-lg mb-2">Multiple Bill</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  User can create Multiple Bill and system help calculate all bill together
                </p>
              </div>

              <div className="bg-[#FBFFE9] dark:bg-gray-700 p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-lg mb-2">Smart Scanning</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  We enhance feature smart scan bill to help user easy create bill
                </p>
              </div>

              <div className="bg-[#FBFFE9] dark:bg-gray-700 p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-lg mb-2">Personalize + Budget Reminder</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Customized experience with smart budget tracking and timely reminders
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Alternative options */}
        <div className="bg-white/60 dark:bg-gray-800/60 p-6 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
          <h3 className="text-xl font-bold mb-4 font-mono">Try Our Current Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link
              href="/kraijai/app"
              className="bg-[#829aff] text-white p-4 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono text-center font-bold"
            >
              Create Individual Bill
            </Link>
            <Link
              href="/kraijai/list"
              className="bg-green-500 text-white p-4 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_black] hover:shadow-[6px_6px_0px_0px_black] transition-all font-mono text-center font-bold"
            >
              View My Bills
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
