import React, { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { LoginModal } from './components/LoginModal';
import { RegisterModal } from './components/RegisterModal';
import { AdminPortal } from './components/AdminPortal';
import { EmployeePortal } from './components/EmployeePortal';
import { supabase } from './services/supabase';
import * as supabaseService from './services/supabaseService';
import type { ModalType, Profile, User } from './types';

const App: React.FC = () => {
  const [session, setSession] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [modal, setModal] = useState<ModalType | null>(null);
  const [loading, setLoading] = useState(true); // Initial app load
  const [profileLoading, setProfileLoading] = useState(false); // Specific profile fetch

  const fetchProfile = async (user: User) => {
    setProfileLoading(true);
    try {
      let profile = await supabaseService.getUserProfile(user.id);
      if (!profile) {
        console.warn("App: Profile not found initially, attempting to ensure profile exists...");
        profile = await supabaseService.ensureUserProfile(user);
      }
      setUserProfile(profile);
    } catch (err) {
      console.error('App: Failed to fetch profile', err);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log(`App: Auth state change: ${event}`);
        if (!mounted) return;

        if (session?.user) {
          setSession(session.user);
          // Only fetch profile if not already loaded or if user changed
          if (!userProfile || userProfile.id !== session.user.id) {
            fetchProfile(session.user);
          }
        } else {
          setSession(null);
          setUserProfile(null);
        }

        if (mounted) setLoading(false);
      }
    );

    // Initial check
    supabase.auth.getUser().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error || !data.user) {
        setLoading(false);
        return;
      }

      if (loading) {
        setSession(data.user);
        await fetchProfile(data.user);
        if (mounted) setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Real-time subscription for profile updates
  useEffect(() => {
    if (!session?.id) return;

    const channel = supabase
      .channel('profile-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${session.id}`
        },
        async (payload) => {
          console.log('App: Profile updated via real-time', payload);
          // Type assertion since payload.new is effectively a Profile but typed broadly
          const updatedProfile = payload.new as any;

          // Using fetchProfile to ensure we get a "clean" full profile object with correct types 
          // (or just setting state if safe). Supabase payload types can be tricky.
          // Let's re-fetch to be safe and consistent with our Profile type
          if (session) {
            await fetchProfile(session);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.id]);

  const handleLogout = async () => {
    await supabaseService.logout();
    setSession(null);
    setUserProfile(null);
  };

  const handleProfileUpdate = (updatedProfile: Profile) => {
    setUserProfile(updatedProfile);
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-screen text-gray-500">
          Loading Application...
        </div>
      );
    }

    if (!session) {
      return (
        <>
          <LandingPage onLoginClick={(type) => setModal(type)} />
          {(modal === 'adminLogin' || modal === 'employeeLogin') && (
            <LoginModal
              userType={modal === 'adminLogin' ? 'Admin' : 'Employee'}
              onClose={() => setModal(null)}
              onSwitchToAdmin={() => setModal('adminLogin')}
              onSwitchToEmployee={() => setModal('employeeLogin')}
              onSwitchToRegister={
                modal === 'adminLogin' ? () => setModal('adminRegister') : undefined
              }
            />
          )}
          {modal === 'adminRegister' && (
            <RegisterModal
              onClose={() => setModal(null)}
              onSwitchToLogin={() => setModal('adminLogin')}
            />
          )}
        </>
      );
    }

    // Session exists, but profile is loading or failed
    if (!userProfile) {
      if (profileLoading) {
        return (
          <div className="flex flex-col items-center justify-center h-screen gap-4">
            <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600 font-medium">Loading User Profile...</p>
          </div>
        );
      }

      // Profile load failed
      return (
        <div className="flex flex-col items-center justify-center h-screen gap-4 p-4 text-center">
          <div className="bg-red-50 p-4 rounded-full">
            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-900">Connection Error</h3>
          <p className="text-gray-500 max-w-sm">
            We successfully logged you in, but couldn't load your profile details. This is usually due to a temporary network issue.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => session && fetchProfile(session)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
            >
              Retry Connection
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Log Out
            </button>
          </div>
        </div>
      );
    }

    // Admins and HR Admins get the full portal
    if (userProfile.role === 'Admin' || userProfile.role === 'HR Admin') {
      return <AdminPortal user={userProfile} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />;
    }

    // Employees and Managers get the employee-focused portal
    return (
      <EmployeePortal
        user={userProfile}
        onLogout={handleLogout}
        onProfileUpdate={handleProfileUpdate}
      />
    );
  };

  return renderContent();
};

export default App;