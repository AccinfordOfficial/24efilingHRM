import React, { useState, SVGProps } from 'react';
// Fix: Correctly import Employee type.
import type { LeaveRequest, Employee } from '../types';
// FIX: The import for firebaseService was removed as it is obsolete after the migration to Supabase and was causing a module resolution error.

interface LeaveRequestsProps {
    requests: LeaveRequest[];
    user: Employee;
    isAdmin: boolean;
    onAddRequest: (request: Omit<LeaveRequest, 'id' | 'created_at' | 'employee_name'>) => Promise<void>;
    onUpdateRequest: (id: string, status: LeaveRequest['status']) => Promise<void>;
}

const getStatusColor = (status: LeaveRequest['status']) => {
    switch (status) {
        case 'Approved': return 'bg-green-100 text-green-800';
        case 'Pending': return 'bg-yellow-100 text-yellow-800';
        case 'Rejected': return 'bg-red-100 text-red-800';
    }
};

const AddLeaveRequestModal: React.FC<{onClose: () => void, onAdd: (request: Omit<LeaveRequest, 'id' | 'created_at' | 'employee_name'>) => Promise<void>, employeeId: string}> = ({onClose, onAdd, employeeId}) => {
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const startDate = new Date(formData.get('start_date') as string);
        const endDate = new Date(formData.get('end_date') as string);
        const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;

        const newRequest = {
            employee_id: employeeId,
            type: formData.get('type') as LeaveRequest['type'],
            start_date: formData.get('start_date') as string,
            end_date: formData.get('end_date') as string,
            days: days > 0 ? days : 1,
            status: 'Pending' as LeaveRequest['status'],
        };
        await onAdd(newRequest);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-lg font-semibold">New Leave Request</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200">
                        <XMarkIcon className="h-6 w-6 text-gray-600" />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="type" className="block text-sm font-medium text-gray-700">Leave Type</label>
                        <select name="type" id="type" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500">
                            <option>Casual</option>
                            <option>Sick</option>
                            <option>Vacation</option>
                        </select>
                    </div>
                    <div></div>
                    <div>
                        <label htmlFor="start_date" className="block text-sm font-medium text-gray-700">Start Date</label>
                        <input type="date" name="start_date" id="start_date" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500" />
                    </div>
                     <div>
                        <label htmlFor="end_date" className="block text-sm font-medium text-gray-700">End Date</label>
                        <input type="date" name="end_date" id="end_date" required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500" />
                    </div>
                    <div className="sm:col-span-2 text-right mt-4">
                        <button type="button" onClick={onClose} className="mr-2 inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                        <button type="submit" className="inline-flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700">Submit Request</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


export const LeaveRequests: React.FC<LeaveRequestsProps> = ({ requests, user, isAdmin, onAddRequest, onUpdateRequest }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <>
            <div className="bg-white rounded-lg shadow-sm">
                <div className="p-4 border-b flex flex-col sm:flex-row justify-between items-center gap-4">
                    <h1 className="text-xl font-bold text-gray-800">Leave Requests</h1>
                    {!isAdmin && (
                        <button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                            Request Leave
                        </button>
                    )}
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dates</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                {isAdmin && <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {requests.map(req => (
                                <tr key={req.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{req.employee_name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{req.type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(req.start_date).toLocaleDateString()} - {new Date(req.end_date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{req.days}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(req.status)}`}>
                                            {req.status}
                                        </span>
                                    </td>
                                    {isAdmin && req.status === 'Pending' && (
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                            <button onClick={() => onUpdateRequest(req.id, 'Approved')} className="text-green-600 hover:text-green-900">Approve</button>
                                            <button onClick={() => onUpdateRequest(req.id, 'Rejected')} className="text-red-600 hover:text-red-900">Reject</button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {requests.length === 0 && (
                        <div className="text-center py-12 text-gray-500">
                            <p>No leave requests found.</p>
                        </div>
                    )}
                </div>
            </div>
            {isModalOpen && <AddLeaveRequestModal onClose={() => setIsModalOpen(false)} onAdd={onAddRequest} employeeId={user.id} />}
        </>
    );
};

function XMarkIcon(props: SVGProps<SVGSVGElement>) { return ( <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" ><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> );}