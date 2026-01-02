import React, { useState, SVGProps } from 'react';
import * as supabaseService from '../services/supabaseService';

interface RegisterModalProps {
  onClose: () => void;
  onSwitchToLogin: () => void;
}

export const RegisterModal: React.FC<RegisterModalProps> = ({ onClose, onSwitchToLogin }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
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
      await supabaseService.registerAdmin({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
      });
      setSuccess(true);
    } catch (err: any) {
        setError(err.message || 'An unknown error occurred during registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 rounded-t-xl bg-danger-600 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">Admin Registration</h2>
              <p className="text-sm opacity-80">Create your administrator account</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        {success ? (
            <div className="p-8 text-center">
                <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800">Registration Successful!</h3>
                <p className="text-gray-600 mt-2">A confirmation email has been sent. Please check your inbox to verify your account.</p>
                <button 
                    onClick={onSwitchToLogin}
                    className="mt-6 w-full py-3 px-4 text-white font-semibold rounded-lg bg-danger-600 hover:bg-danger-700 transition-colors"
                >
                    Go to Login
                </button>
            </div>
        ) : (
            <form className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4" onSubmit={handleSubmit}>
                <div className="sm:col-span-1">
                    <label htmlFor="first_name_reg" className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                    <input type="text" id="first_name_reg" name="first_name" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-danger-500 focus:border-danger-500"/>
                </div>
                <div className="sm:col-span-1">
                    <label htmlFor="last_name_reg" className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                    <input type="text" id="last_name_reg" name="last_name" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-danger-500 focus:border-danger-500"/>
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="email_reg" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <input type="email" id="email_reg" name="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-danger-500 focus:border-danger-500" placeholder="admin@company.com"/>
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="password_reg" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input type="password" id="password_reg" name="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-danger-500 focus:border-danger-500" placeholder="Min. 6 characters"/>
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="confirm_password_reg" className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                    <input type="password" id="confirm_password_reg" name="confirm_password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-danger-500 focus:border-danger-500"/>
                </div>
            
                {error && <p className="sm:col-span-2 text-xs text-red-600 text-center">{error}</p>}

                <div className="sm:col-span-2 mt-2">
                    <button type="submit" disabled={loading} className="w-full py-3 px-4 text-white font-semibold rounded-lg bg-danger-600 hover:bg-danger-700 transition-colors disabled:opacity-75">
                        {loading ? 'Registering...' : 'Create Account'}
                    </button>
                </div>

                <p className="sm:col-span-2 text-center text-xs text-gray-500 pt-2">
                    Already have an account? <button type="button" onClick={onSwitchToLogin} className="font-semibold text-danger-600 hover:underline">Login here</button>
                </p>
            </form>
        )}
      </div>
    </div>
  );
};

const XMarkIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const CheckCircleIcon = (props: SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;