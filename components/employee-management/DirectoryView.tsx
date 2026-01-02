import React, { useState, useMemo } from 'react';
import type { Employee } from '../../legacyTypes';
import { Phone, Mail, MapPin } from 'lucide-react';

interface DirectoryViewProps {
    employees: Employee[];
    onViewProfile: (employee: Employee) => void;
}

export const DirectoryView: React.FC<DirectoryViewProps> = ({ employees, onViewProfile }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {employees.map(employee => (
                <div key={employee.id} className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 relative group flex flex-col h-full overflow-hidden border border-gray-100 transform hover:-translate-y-1">
                    {/* ID Card Header */}
                    <div className="absolute top-0 left-0 right-0 h-[220px] bg-[#1e3a8a] rounded-t-xl z-0">
                        {/* Logo */}
                        <div className="pt-3 flex justify-center">
                            <img src="/id-card-logo.png" alt="24eFiling" className="h-10 object-contain drop-shadow-md" />
                        </div>

                        {/* Avatar */}
                        <div className="mt-3 flex justify-center">
                            <div className="h-28 w-28 rounded-full border-[3px] border-white/30 p-1">
                                <div className="h-full w-full rounded-full border-[3px] border-red-600 overflow-hidden bg-white">
                                    {employee.avatar_url ? (
                                        <img src={employee.avatar_url} alt={employee.first_name} className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="h-full w-full flex items-center justify-center bg-gray-100 text-gray-500 text-3xl font-bold uppercase">
                                            {employee.first_name?.[0]}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Name */}
                        <div className="mt-2 text-center">
                            <h3 className="text-lg font-bold text-white truncate px-4">{employee.first_name} {employee.last_name}</h3>
                        </div>

                        {/* Red Pill / Designation */}
                        <div className="mt-2 mx-auto px-4 py-0.5 bg-red-600 rounded-full inline-block max-w-[90%] flex justify-center items-center shadow-md">
                            <p className="text-white text-[10px] font-bold tracking-wide uppercase truncate mx-auto">{employee.job_title || 'Employee'}</p>
                        </div>
                    </div>

                    {/* Body Content */}
                    <div className="mt-[220px] flex-1 flex flex-col p-6 pt-4">
                        <div className="space-y-3 mt-2">
                            <div className="flex gap-4 items-center">
                                <Phone className="w-4 h-4 text-gray-400" />
                                <span className="text-sm font-medium text-gray-600">{employee.phone || '9640361626'}</span>
                            </div>
                            <div className="flex gap-4 items-center">
                                <Mail className="w-4 h-4 text-gray-400" />
                                <span className="text-sm font-medium text-gray-600 truncate" title={employee.email}>{employee.email}</span>
                            </div>
                            {/* Optional Location */}
                            {employee.location && (
                                <div className="flex gap-4 items-center">
                                    <MapPin className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm font-medium text-gray-600">{employee.location}</span>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 pt-4 border-t border-gray-100">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onViewProfile(employee);
                                }}
                                className="w-full py-2 bg-white border border-indigo-100 text-indigo-600 font-bold rounded-lg hover:bg-indigo-50 transition-colors text-sm shadow-sm"
                            >
                                View Profile
                            </button>
                        </div>
                    </div>
                </div>
            ))}
            {employees.length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-500">
                    No employees found matching filters.
                </div>
            )}
        </div>
    );
};
