
import React, { useState } from 'react';
// Fix: Correctly import Employee type.
import type { Employee } from '../types';
import { EditProfileModal } from './EditProfileModal';

interface ProfileProps {
    user: Employee | null;
    onUpdateProfile: (updates: Partial<Employee>) => Promise<void>;
}

export const Profile: React.FC<ProfileProps> = ({ user, onUpdateProfile }) => {
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    if (!user) {
        return <div>Loading profile...</div>;
    }

    const handleSaveProfile = async (updates: Partial<Employee>) => {
        await onUpdateProfile(updates);
    };

    return (
        <>
            <div className="bg-white p-6 rounded-lg shadow-sm">
                <div className="flex flex-col items-center md:flex-row md:items-start space-y-4 md:space-y-0 md:space-x-6">
                    <div className="w-24 h-24 bg-primary-600 rounded-full flex items-center justify-center text-white text-4xl font-bold">
                        {(user.first_name || ' ').charAt(0)}
                    </div>
                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-2xl font-bold text-gray-800">{(user.first_name || '')} {(user.last_name || '')}</h1>
                        <p className="text-gray-500">{user.job_title}</p>
                        <button
                            onClick={() => setIsEditModalOpen(true)}
                            className="mt-4 px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                        >
                            Edit Profile
                        </button>
                    </div>
                </div>

                <div className="mt-8 border-t pt-6">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">Personal Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <label className="font-medium text-gray-500">Full Name</label>
                            <p className="text-gray-800">{(user.first_name || '')} {(user.last_name || '')}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Email Address</label>
                            <p className="text-gray-800">{user.email}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Phone</label>
                            <p className="text-gray-800">{user.phone || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Date of Birth</label>
                            <p className="text-gray-800">{user.date_of_birth || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Gender</label>
                            <p className="text-gray-800">{user.gender || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Department</label>
                            <p className="text-gray-800">{user.department}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Location</label>
                            <p className="text-gray-800">{user.location}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Manager</label>
                            <p className="text-gray-800">{user.manager}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Hire Date</label>
                            <p className="text-gray-800">{new Date(user.hire_date).toLocaleDateString()}</p>
                        </div>
                        <div className="md:col-span-2 mt-4">
                            <h3 className="font-semibold text-gray-800 mb-2">Address Information</h3>
                        </div>
                        <div className="md:col-span-2">
                            <label className="font-medium text-gray-500">Current Address</label>
                            <p className="text-gray-800">{user.current_address || 'N/A'}</p>
                        </div>
                        <div className="md:col-span-2">
                            <label className="font-medium text-gray-500">Permanent Address</label>
                            <p className="text-gray-800">{user.permanent_address || 'N/A'}</p>
                        </div>
                        <div className="md:col-span-2 mt-4">
                            <h3 className="font-semibold text-gray-800 mb-2">Emergency Contact</h3>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Name</label>
                            <p className="text-gray-800">{user.emergency_contact_name || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Phone</label>
                            <p className="text-gray-800">{user.emergency_contact_phone || 'N/A'}</p>
                        </div>
                        <div>
                            <label className="font-medium text-gray-500">Relationship</label>
                            <p className="text-gray-800">{user.emergency_contact_relation || 'N/A'}</p>
                        </div>
                    </div>
                </div>
            </div>
            {isEditModalOpen && (
                <EditProfileModal
                    user={user}
                    onClose={() => setIsEditModalOpen(false)}
                    onSave={handleSaveProfile}
                />
            )}
        </>
    );
};
