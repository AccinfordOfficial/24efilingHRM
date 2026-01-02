

import React, { useState, SVGProps } from 'react';
import * as supabaseService from '../services/supabaseService';

interface UpdatePasswordModalProps {
  onClose: () => void;
}

export const UpdatePasswordModal: React.FC<UpdatePasswordModalProps> = ({ onClose }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
    }
    if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
    }

    setLoading(true);
    try {
        await supabaseService.updatePassword(password);
        setMessage('Your password has been updated successfully.');
    } catch (err: any) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all" onClick={(e) => e.stopPropagation()}>
        <div className={`p-6 rounded-t-xl bg-gray-700 text-white`}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">Update Password</h2>
              <p className="text-sm opacity-80">Enter your new password below</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        <form className="p-8 space-y-6" onSubmit={handleSubmit}>
          {!message ? (
            <>
              <div>
                <label htmlFor="password"  className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <LockClosedIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <input type="password" id="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={`block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500`} placeholder="New password (min. 6 chars)"/>
                </div>
              </div>
              <div>
                <label htmlFor="confirmPassword"  className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <LockClosedIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <input type="password" id="confirmPassword" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500`} placeholder="Confirm new password"/>
                </div>
              </div>
              
              {error && <p className="text-xs text-red-600">{error}</p>}

              <button type="submit" disabled={loading} className={`w-full py-3 px-4 text-white font-semibold rounded-lg bg-primary-600 hover:bg-primary-700 transition-colors disabled:opacity-75`}>
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </>
          ) : (
            <div className="text-center space-y-4">
                <p className="text-sm text-green-700 bg-green-50 p-4 rounded-md">{message}</p>
                <button onClick={onClose} className="w-full py-2 px-4 text-white font-semibold rounded-lg bg-gray-600 hover:bg-gray-700">Close</button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

// Icons
const XMarkIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const LockClosedIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>;