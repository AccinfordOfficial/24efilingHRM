import React, { useState, SVGProps } from 'react';
import * as supabaseService from '../services/supabaseService';
import type { UserRole } from '../types';


interface LoginModalProps {
  userType: 'Admin' | 'Employee';
  onClose: () => void;
  onSwitchToAdmin?: () => void;
  onSwitchToEmployee?: () => void;
  onSwitchToRegister?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ userType, onClose, onSwitchToAdmin, onSwitchToEmployee, onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isAdminLogin = userType === 'Admin';
  const theme = {
    bg: isAdminLogin ? 'bg-danger-600' : 'bg-primary-600',
    hoverBg: isAdminLogin ? 'bg-danger-700' : 'bg-primary-700',
    ring: isAdminLogin ? 'focus:ring-danger-500' : 'focus:ring-primary-500',
    border: isAdminLogin ? 'focus:border-danger-500' : 'focus:border-primary-500',
    text: isAdminLogin ? 'text-danger-600' : 'text-primary-600'
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const expectedRoles: UserRole[] = isAdminLogin ? ['Admin', 'HR Admin'] : ['Employee', 'Manager'];

      // Create a timeout promise
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Login request timed out. Please check your network or try again.')), 60000));

      // Race the login against the timeout
      await Promise.race([
        supabaseService.login(email, password, expectedRoles),
        timeout
      ]);

      // Successful login is handled by the onAuthStateChange listener in App.tsx
      onClose();
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.message && err.message.toLowerCase().includes('email not confirmed')) {
        setError('Please confirm your email address before logging in. Check your inbox (and spam folder) for the confirmation link.');
      } else {
        setError(err.message || 'An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all" onClick={(e) => e.stopPropagation()}>
        <div className={`p-6 rounded-t-xl ${theme.bg} text-white`}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">{userType} Login</h2>
              <p className="text-sm opacity-80">Enter your credentials to access your dashboard</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        <form className="p-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <EnvelopeIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input type="email" id="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`bg-white block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 ${theme.ring} ${theme.border}`} placeholder={isAdminLogin ? 'admin@company.com' : 'your.email@company.com'} />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LockClosedIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`bg-white block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 ${theme.ring} ${theme.border}`}
                placeholder="password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                ) : (
                  <EyeIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                )}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button type="submit" disabled={loading} className={`w-full py-3 px-4 text-white font-semibold rounded-lg ${theme.bg} ${theme.hoverBg} transition-colors disabled:opacity-75`}>
            {loading ? 'Logging in...' : 'Login'}
          </button>

          <div className="text-center text-xs text-gray-500 space-y-2 pt-2">
            <p>
              {userType === 'Employee' && onSwitchToAdmin && (
                <>Not an Employee? <button type="button" onClick={onSwitchToAdmin} className={`font-semibold ${theme.text} hover:underline`}>Login as Admin</button></>
              )}
              {userType === 'Admin' && onSwitchToEmployee && (
                <>Not an Admin? <button type="button" onClick={onSwitchToEmployee} className={`font-semibold ${theme.text} hover:underline`}>Login as Employee</button></>
              )}
            </p>
            {userType === 'Admin' && onSwitchToRegister && (
              <p>
                Don't have an account? <button type="button" onClick={onSwitchToRegister} className={`font-semibold ${theme.text} hover:underline`}>Register as Admin</button>
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

// Icons
const XMarkIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const EnvelopeIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25-2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>;
const LockClosedIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>;
const EyeIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const EyeSlashIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>;