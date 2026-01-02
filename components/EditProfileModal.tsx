

import React, { useState, SVGProps, useEffect } from 'react';
import type { Employee } from '../legacyTypes';

interface EditProfileModalProps {
    user: Employee;
    onClose: () => void;
    onSave: (updates: Partial<Employee>) => Promise<void>;
}

type Tab = 'Personal' | 'Address' | 'Emergency';

export const EditProfileModal: React.FC<EditProfileModalProps> = ({ user, onClose, onSave }) => {
    const [activeTab, setActiveTab] = useState<Tab>('Personal');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Personal
    const [firstName, setFirstName] = useState(user.first_name || '');
    const [lastName, setLastName] = useState(user.last_name || '');
    const [phone, setPhone] = useState(user.phone || '');
    const [dob, setDob] = useState(user.date_of_birth || '');
    const [gender, setGender] = useState(user.gender || '');
    const [jobTitle, setJobTitle] = useState(user.job_title || '');
    const [location, setLocation] = useState(user.location || '');

    // Address
    const [currentAddress, setCurrentAddress] = useState(user.current_address || '');
    const [permanentAddress, setPermanentAddress] = useState(user.permanent_address || '');

    // Emergency
    const [emergencyName, setEmergencyName] = useState(user.emergency_contact_name || '');
    const [emergencyPhone, setEmergencyPhone] = useState(user.emergency_contact_phone || '');
    const [emergencyRelation, setEmergencyRelation] = useState(user.emergency_contact_relation || '');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await onSave({
                first_name: firstName,
                last_name: lastName,
                phone,
                date_of_birth: dob,
                gender,
                job_title: jobTitle,
                location,
                current_address: currentAddress,
                permanent_address: permanentAddress,
                emergency_contact_name: emergencyName,
                emergency_contact_phone: emergencyPhone,
                emergency_contact_relation: emergencyRelation,
            });
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const TabButton: React.FC<{ name: Tab; label: string }> = ({ name, label }) => (
        <button
            type="button"
            onClick={() => setActiveTab(name)}
            className={`flex-1 py-4 px-1 border-b-2 font-medium text-sm ${activeTab === name
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
        >
            {label}
        </button>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl transform transition-all flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                <div className="p-6 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
                    <h2 className="text-xl font-bold text-gray-800">Edit Profile</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 transition-colors">
                        <XMarkIcon className="h-6 w-6 text-gray-500" />
                    </button>
                </div>

                <div className="flex border-b px-6">
                    <TabButton name="Personal" label="Personal Info" />
                    <TabButton name="Address" label="Addresses" />
                    <TabButton name="Emergency" label="Emergency Contact" />
                </div>

                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
                    <div className="space-y-6">
                        {activeTab === 'Personal' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">First Name</label>
                                    <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" required />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Last Name</label>
                                    <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" required />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Phone Number</label>
                                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                                    <input type="date" value={dob} onChange={e => setDob(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Gender</label>
                                    <select value={gender} onChange={e => setGender(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm">
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Job Title</label>
                                    <input type="text" value={jobTitle} onChange={e => setJobTitle(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700">Office Location</label>
                                    <input type="text" value={location} onChange={e => setLocation(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                                </div>
                            </div>
                        )}

                        {activeTab === 'Address' && (
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Current Address</label>
                                    <textarea rows={3} value={currentAddress} onChange={e => setCurrentAddress(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" placeholder="Street address, City, State, Zip" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Permanent Address</label>
                                    <textarea rows={3} value={permanentAddress} onChange={e => setPermanentAddress(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" placeholder="Street address, City, State, Zip" />
                                </div>
                            </div>
                        )}

                        {activeTab === 'Emergency' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700">Contact Name</label>
                                    <input type="text" value={emergencyName} onChange={e => setEmergencyName(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Contact Phone</label>
                                    <input type="tel" value={emergencyPhone} onChange={e => setEmergencyPhone(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Relationship</label>
                                    <input type="text" value={emergencyRelation} onChange={e => setEmergencyRelation(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-primary-500 focus:border-primary-500 sm:text-sm" placeholder="e.g. Spouse, Parent" />
                                </div>
                            </div>
                        )}

                        {error && <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>}
                    </div>
                </form>

                <div className="p-6 border-t bg-gray-50 rounded-b-xl flex justify-end space-x-3">
                    <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                        Cancel
                    </button>
                    <button onClick={handleSubmit} disabled={loading} className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50">
                        {loading ? 'Saving Changes...' : 'Save Profile'}
                    </button>
                </div>
            </div>
        </div>
    );
};

function XMarkIcon(props: SVGProps<SVGSVGElement>) { return (<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" ><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>); }