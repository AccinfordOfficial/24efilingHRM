import React, { useState } from 'react';
import { LeaveType, LeaveRequest } from '../../types';
import { Upload, X, FileText, Calendar, AlertCircle } from 'lucide-react';
import * as supabaseService from '../../services/supabaseService';

interface LeaveRequestFormProps {
    leaveTypes: LeaveType[];
    onSubmit: (data: any) => Promise<void>;
    onCancel: () => void;
    leaveBalances: { typeId: string, remaining: number }[];
    employeeId: string;
}

export const LeaveRequestForm: React.FC<LeaveRequestFormProps> = ({ leaveTypes, leaveBalances, onSubmit, onCancel, employeeId }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [attachment, setAttachment] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    // Form state
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [leaveTypeId, setLeaveTypeId] = useState('');
    const [reason, setReason] = useState('');
    const [isHalfDay, setIsHalfDay] = useState(false);

    const calculateDays = () => {
        if (!startDate || !endDate) return 0;
        const start = new Date(startDate);
        const end = new Date(endDate);
        if (end < start) return 0;

        // If single day and half day selected
        if (start.getTime() === end.getTime() && isHalfDay) {
            return 0.5;
        }

        // Simple calculation (inclusive)
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays;
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setAttachment(e.target.files[0]);
            // Create preview if it's an image
            if (e.target.files[0].type.startsWith('image/')) {
                setPreviewUrl(URL.createObjectURL(e.target.files[0]));
            } else {
                setPreviewUrl(null);
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (!leaveTypeId) throw new Error("Please select a leave type.");
            if (!startDate || !endDate) throw new Error("Please select dates.");
            const days = calculateDays();
            if (days <= 0) throw new Error("End date cannot be before start date.");

            const balance = leaveBalances.find(b => b.typeId === leaveTypeId);
            if (balance && days > balance.remaining) {
                throw new Error(`Insufficient leave balance. You have ${balance.remaining} days remaining, but requested ${days} days.`);
            }

            let attachmentUrl = null;
            if (attachment) {
                attachmentUrl = await supabaseService.uploadLeaveAttachment(attachment);
            }

            const selectedLeaveType = leaveTypes.find(t => t.id === leaveTypeId);
            const typeName = selectedLeaveType ? selectedLeaveType.name : 'Leave';

            await onSubmit({
                employee_id: employeeId,
                leave_type_id: leaveTypeId,
                type: typeName, // Legacy field required by DB
                start_date: startDate,
                end_date: endDate,
                days,
                reason,
                status: 'Pending',
                attachment_url: attachmentUrl
            });

            // onCancel closes the modal
            onCancel();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h2 className="text-xl font-bold text-gray-900">Request Leave</h2>
                    <button onClick={onCancel} className="p-2 hover:bg-white rounded-full transition-colors text-gray-500">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto">
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            {error}
                        </div>
                    )}

                    <form id="leave-form" onSubmit={handleSubmit} className="space-y-5">
                        {/* Leave Type */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Leave Type</label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {leaveTypes.map(type => (
                                    <label key={type.id} className={`cursor-pointer border rounded-xl p-3 flex flex-col gap-1 transition-all ${leaveTypeId === type.id ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200 hover:border-blue-200'}`}>
                                        <input
                                            type="radio"
                                            name="leaveType"
                                            value={type.id}
                                            className="sr-only"
                                            checked={leaveTypeId === type.id}
                                            onChange={(e) => setLeaveTypeId(e.target.value)}
                                        />
                                        <span className="font-medium text-sm text-gray-900">{type.name}</span>
                                        <span className="text-xs text-gray-500">{type.days_allowed} Days/Yr</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Dates */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">From Date</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        className="w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                                        required
                                    />
                                    <Calendar className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">To Date</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className="w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                                        required
                                    />
                                    <Calendar className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                                </div>
                            </div>
                        </div>

                        {startDate && endDate && (
                            <div className="flex flex-col gap-2">
                                {/* Half Day Toggle - Only if same day */}
                                {startDate === endDate && (
                                    <label className="flex items-center gap-2 cursor-pointer bg-gray-50 p-2 rounded-lg border border-gray-100">
                                        <div className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" checked={isHalfDay} onChange={(e) => setIsHalfDay(e.target.checked)} className="sr-only peer" />
                                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                        </div>
                                        <span className="text-sm font-medium text-gray-700">Apply for Half Day</span>
                                    </label>
                                )}
                            </div>
                        )}

                        {startDate && endDate && (
                            <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex justify-between items-center">
                                <span>Total Duration</span>
                                <span>{calculateDays()} Days</span>
                            </div>
                        )}

                        {/* Reason */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Reason</label>
                            <textarea
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                                placeholder="Please provide a reason for your leave..."
                                rows={3}
                                required
                            ></textarea>
                        </div>

                        {/* Attachment */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Attachment (Optional)</label>
                            <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors relative">
                                <input
                                    type="file"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                {attachment ? (
                                    <div className="flex items-center justify-center gap-2 text-blue-600 bg-blue-50 py-1 px-3 rounded-full inline-block">
                                        <FileText className="w-4 h-4" />
                                        <span className="text-sm font-medium truncate max-w-[200px]">{attachment.name}</span>
                                    </div>
                                ) : (
                                    <div className="text-gray-500 flex flex-col items-center gap-1">
                                        <Upload className="w-6 h-6 text-gray-400" />
                                        <span className="text-sm">Click to upload medical certificate or other docs</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </form>
                </div>

                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-5 py-2.5 text-gray-700 font-medium hover:bg-white border border-transparent hover:border-gray-200 rounded-xl transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="leave-form"
                        disabled={loading}
                        className="px-5 py-2.5 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 transition-colors shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {loading ? 'Submitting...' : 'Submit Request'}
                    </button>
                </div>
            </div>
        </div>
    );
};
