import React, { useState, useEffect } from 'react';
import { X, User, Upload } from 'lucide-react';
import { DEPARTMENTS, JOB_TITLES } from '../../data/organization';
import * as supabaseService from '../../services/supabaseService';
import type { NewEmployeePayload } from '../../services/supabaseService';
import type { Employee } from '../../legacyTypes';

interface EmployeeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: NewEmployeePayload | Partial<Employee>) => Promise<void>;
    initialData?: Employee;
    mode: 'add' | 'edit';
    employees?: Employee[];
}

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
    isOpen,
    onClose,
    onSubmit,
    initialData,
    mode,
    employees = []
}) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(initialData?.avatar_url || null);

    useEffect(() => {
        if (isOpen) {
            if (mode === 'edit' && initialData) {
                setPreviewUrl(initialData.avatar_url || null);
            } else {
                setPreviewUrl(null);
                setAvatarFile(null);
            }
        }
    }, [isOpen, mode, initialData]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const formData = new FormData(e.currentTarget);

            // Validation for Avatar
            if (mode === 'edit' && !avatarFile && !previewUrl) {
                // Requirement: uploading avatar is mandatory in edit (interpreting as "must have an avatar")
                // If the user removed it or never had one, they must upload.
                throw new Error("An avatar image is mandatory.");
            }
            // For Add mode, let's also enforce it if we want, but the requirement specifically said "Edit button... mandatory".
            // The user also complained about Add mode not saving image.

            let avatarUrl = initialData?.avatar_url || '';

            if (avatarFile) {
                const uploadedUrl = await supabaseService.uploadAvatar(avatarFile);
                if (uploadedUrl) {
                    avatarUrl = uploadedUrl;
                }
            }

            const payload: any = {
                first_name: formData.get('first_name') as string,
                last_name: formData.get('last_name') as string,
                email: formData.get('email') as string,
                job_title: formData.get('job_title') as string,
                department: formData.get('department') as string,
                role: formData.get('role') as any,
                employee_code: formData.get('employee_code') as string,
                office: formData.get('office') as string,
                phone: formData.get('phone') as string,
                employment_type: formData.get('employment_type') as any,
                avatar_url: avatarUrl,
                manager_id: formData.get('manager_id') as string || null,
            };

            await onSubmit(payload);
            onClose();
        } catch (err: any) {
            console.error("Modal Submit Error:", err);
            setError(err.message || 'An error occurred.');
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setAvatarFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 h-[90vh] flex flex-col">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">{mode === 'add' ? 'Add New Employee' : 'Edit Employee Details'}</h2>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {mode === 'add' ? 'Enter details to create a new employee profile.' : 'Update employee information.'}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-200 transition-colors">
                        <X className="h-5 w-5 text-gray-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-grow">
                    {/* Avatar Upload Selection - Mandatory style */}
                    <div className="flex flex-col items-center justify-center mb-6">
                        <div className={`w-24 h-24 rounded-full bg-gray-100 border-2 border-dashed ${error && !previewUrl ? 'border-red-500' : 'border-gray-300'} flex items-center justify-center overflow-hidden relative group cursor-pointer hover:border-red-500 transition-colors`}>
                            {previewUrl ? (
                                <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                            ) : (
                                <User className="w-10 h-10 text-gray-400" />
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                required={mode === 'edit' && !previewUrl} // Required in edit if no preview
                            />
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <span className="text-white text-xs font-medium flex items-center gap-1">
                                    <Upload className="w-3 h-3" /> Upload
                                </span>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                            Click to upload photo {mode === 'edit' && <span className="text-red-600">*</span>}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">First Name</label>
                            <input name="first_name" defaultValue={initialData?.first_name} required className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border" placeholder="e.g. Jane" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Last Name</label>
                            <input name="last_name" defaultValue={initialData?.last_name} required className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border" placeholder="e.g. Doe" />
                        </div>

                        <div className="sm:col-span-2 space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Email Address</label>
                            <input
                                type="email"
                                name="email"
                                defaultValue={initialData?.email}
                                required
                                disabled={mode === 'edit'} // Usually can't change email easily as it's auth ID
                                className={`w-full text-sm border-gray-300 rounded-lg shadow-sm px-3 py-2 border ${mode === 'edit' ? 'bg-gray-100 cursor-not-allowed' : 'focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'}`}
                                placeholder="jane.doe@company.com"
                            />
                            {mode === 'add' && <p className="text-xs text-gray-500">Invitation will be sent to this email.</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Employee ID</label>
                            <input name="employee_code" defaultValue={initialData?.employee_number} className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border" placeholder="e.g. AO001" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Job Title</label>
                            <select name="job_title" defaultValue={initialData?.job_title} required className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border bg-white">
                                <option value="">Select Job Title...</option>
                                {JOB_TITLES.map((group, idx) => (
                                    <optgroup key={idx} label={group.label}>
                                        {group.options.map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Department</label>
                            <select name="department" defaultValue={initialData?.department} required className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border bg-white">
                                <option value="">Select Department...</option>
                                {DEPARTMENTS.map((group, idx) => (
                                    <optgroup key={idx} label={group.label}>
                                        {group.options.map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Office Location</label>
                            <input name="office" defaultValue={initialData?.location} className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border" placeholder="e.g. Axis Building" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Phone</label>
                            <input name="phone" defaultValue={initialData?.phone} className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border" placeholder="e.g. 555-0123" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Employment Type</label>
                            <select name="employment_type" defaultValue={initialData?.employment_type} required className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border bg-white">
                                <option value="FULL_TIME">Full Time</option>
                                <option value="PART_TIME">Part Time</option>
                                <option value="CONTRACT">Contractor</option>
                                <option value="INTERN">Intern</option>
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Reports To (Manager)</label>
                            <select name="manager_id" defaultValue={initialData?.manager || ''} className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border bg-white">
                                <option value="">No Manager (Top Level)</option>
                                {employees
                                    .filter(emp => emp.id !== initialData?.id) // Prevent selecting self
                                    .map(emp => (
                                        <option key={emp.id} value={emp.id}>
                                            {emp.first_name} {emp.last_name} - {emp.job_title}
                                        </option>
                                    ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700">Role</label>
                            <select name="role" defaultValue={initialData?.role} required className="w-full text-sm border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 px-3 py-2 border bg-white">
                                <option value="Employee">Employee</option>
                                <option value="Admin">Admin</option>
                                <option value="HR Admin">HR Admin</option>
                                <option value="Manager">Manager</option>
                            </select>
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
                            <span className="font-bold">Error:</span> {error}
                        </div>
                    )}
                </form>

                <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 flex-shrink-0">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-colors">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        onClick={(e) => {
                            const form = e.currentTarget.closest('.bg-white')?.querySelector('form');
                            if (form) form.requestSubmit();
                        }}
                        disabled={loading}
                        className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                        {mode === 'add' ? 'Add Employee' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};
