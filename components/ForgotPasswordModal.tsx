

import React, { useState, SVGProps } from 'react';
import * as supabaseService from '../services/supabaseService';

interface ForgotPasswordModalProps {
  onClose: () => void;
  onSwitchToLogin: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ onClose, onSwitchToLogin }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
        await supabaseService.sendPasswordResetEmail(email);
        setMessage('If an account exists for this email, a password reset link has been sent.');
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
              <h2 className="text-2xl font-bold">Reset Password</h2>
              <p className="text-sm opacity-80">Enter your email to receive a reset link</p>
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
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <EnvelopeIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <input type="email" id="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500`} placeholder="your.email@company.com"/>
                </div>
              </div>
              
              {error && <p className="text-xs text-red-600">{error}</p>}

              <button type="submit" disabled={loading} className={`w-full py-3 px-4 text-white font-semibold rounded-lg bg-primary-600 hover:bg-primary-700 transition-colors disabled:opacity-75`}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </>
          ) : (
            <p className="text-sm text-center text-green-700 bg-green-50 p-4 rounded-md">{message}</p>
          )}


          <div className="text-center text-xs text-gray-500 pt-2">
             <p>
                Remembered your password? <button type="button" onClick={onSwitchToLogin} className={`font-semibold text-primary-600 hover:underline`}>Login here</button>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

// Icons
const XMarkIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const EnvelopeIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25-2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>;