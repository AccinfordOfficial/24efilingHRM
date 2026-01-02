import React, { useState } from 'react';
import { LeaveRequest } from '../../types';
import { CheckCircle, XCircle, Clock, FileText, Download, Eye } from 'lucide-react';

interface LeaveRequestListProps {
    requests: LeaveRequest[];
    isAdmin: boolean; // or isManager
    onUpdateStatus: (id: string, status: LeaveRequest['status'], rejectionReason?: string) => Promise<void>;
}

export const LeaveRequestList: React.FC<LeaveRequestListProps> = ({ requests, isAdmin, onUpdateStatus }) => {
    const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');

    const filteredRequests = requests.filter(req => filter === 'All' ? true : req.status === filter);

    const getStatusBadge = (status: LeaveRequest['status']) => {
        switch (status) {
            case 'Approved':
                return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-100"><CheckCircle className="w-3.5 h-3.5" /> Approved</span>;
            case 'Rejected':
                return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-100"><XCircle className="w-3.5 h-3.5" /> Rejected</span>;
            default:
                return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100"><Clock className="w-3.5 h-3.5" /> Pending</span>;
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex gap-4 overflow-x-auto">
                {(['All', 'Pending', 'Approved', 'Rejected'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setFilter(tab)}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${filter === tab ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                    >
                        {tab} ({tab === 'All' ? requests.length : requests.filter(r => r.status === tab).length})
                    </button>
                ))}
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-500 font-medium">
                        <tr>
                            <th className="px-6 py-4">Employee</th>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Dates</th>
                            <th className="px-6 py-4">Days</th>
                            <th className="px-6 py-4">Status</th>
                            {isAdmin && <th className="px-6 py-4 text-right">Actions</th>}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {filteredRequests.map(req => (
                            <tr key={req.id} className="hover:bg-gray-50 transition-colors group">
                                <td className="px-6 py-4">
                                    <div className="font-medium text-gray-900">{req.employee_name}</div>
                                    <div className="text-xs text-gray-500 max-w-[200px] truncate" title={req.reason}>{req.reason}</div>
                                    {req.attachment_url && (
                                        <a href={req.attachment_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1">
                                            <FileText className="w-3 h-3" /> View Attachment
                                        </a>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: req.leave_type_color || '#ccc' }}></span>
                                        <span className="text-gray-700">{req.leave_type_name || req.type}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-600">
                                    {new Date(req.start_date).toLocaleDateString()} - {new Date(req.end_date).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 font-medium text-gray-900">
                                    {req.days}
                                </td>
                                <td className="px-6 py-4">
                                    {getStatusBadge(req.status)}
                                    {req.status === 'Rejected' && req.rejection_reason && (
                                        <div className="text-xs text-red-600 mt-1 max-w-[150px] truncate" title={req.rejection_reason}>
                                            Note: {req.rejection_reason}
                                        </div>
                                    )}
                                </td>
                                {isAdmin && (
                                    <td className="px-6 py-4 text-right">
                                        {req.status === 'Pending' && (
                                            <div className="flex justify-end gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => onUpdateStatus(req.id, 'Approved')}
                                                    className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 shadow-sm"
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        const reason = prompt("Enter rejection reason (Required):");
                                                        if (reason) {
                                                            onUpdateStatus(req.id, 'Rejected', reason);
                                                        } else if (reason === "") {
                                                            alert("Rejection reason is required.");
                                                        }
                                                    }}
                                                    className="px-3 py-1.5 bg-white border border-gray-200 text-red-600 rounded-lg text-xs font-medium hover:bg-red-50 hover:border-red-100 transition-colors"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                        {filteredRequests.length === 0 && (
                            <tr>
                                <td colSpan={isAdmin ? 6 : 5} className="px-6 py-12 text-center text-gray-400">
                                    No requests found in this category.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
