
import React, { useState, useEffect } from 'react';
import * as supabaseService from '../../services/supabaseService';
import type { PayrollRecord } from '../../types';
import { ArrowDownTrayIcon, EyeIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { generatePayslipPDF } from '../../utils/payslipGenerator';

interface PayslipHistoryProps {
    userId?: string;
    isAdmin?: boolean;
}

const PayslipHistory: React.FC<PayslipHistoryProps> = ({ userId, isAdmin = true }) => {
    const [history, setHistory] = useState<PayrollRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterMonth, setFilterMonth] = useState('');
    const [filterEmployee, setFilterEmployee] = useState('');

    useEffect(() => {
        loadHistory();
    }, [userId]);

    const loadHistory = async () => {
        try {
            const filters: any = {};
            if (userId) filters.employeeId = userId;

            const data = await supabaseService.getPayrollHistory(filters);
            setHistory(data);
        } catch (error) {
            console.error("Failed to load history", error);
        } finally {
            setLoading(false);
        }
    };

    const handleView = (record: PayrollRecord) => {
        if (record.file_url) {
            window.open(record.file_url, '_blank');
        } else {
            alert('Payslip document not found. If you are an admin, try regenerating it.');
        }
    };

    const handleDownload = (record: PayrollRecord) => {
        if (record.file_url) {
            const link = document.createElement('a');
            link.href = record.file_url;
            link.target = '_blank';
            link.download = `Payslip_${record.employee_name || 'Emp'}_${record.pay_period_month}_${record.pay_period_year}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else {
            alert('Payslip document not found.');
        }
    };

    const handleRegenerate = async (record: PayrollRecord) => {
        if (!isAdmin) return;
        const confirm = window.confirm("This will regenerate the PDF based on current stored data. Continue?");
        if (!confirm) return;

        setLoading(true);
        try {
            // 1. Fetch full details
            const { record: fullRecord, earnings, deductions } = await supabaseService.getPayrollDetails(record.id);

            // 2. We need 'Profile' object for generator.
            const employeeProfile: any = (fullRecord as any).employee; // The join returns the profile object

            if (!employeeProfile) throw new Error("Employee profile not found linked to record.");

            // 3. Generate
            const blob = await generatePayslipPDF(fullRecord, earnings, deductions, employeeProfile);
            const file = new File([blob], `payslip_${fullRecord.employee_code || fullRecord.id}_${Date.now()}.pdf`, { type: 'application/pdf' });

            // 4. Upload
            await supabaseService.savePayslipDocument(record.id, file);

            // 5. Refresh
            alert("Payslip regenerated successfully!");
            loadHistory();
        } catch (e) {
            console.error("Regeneration failed", e);
            alert("Failed to regenerate: " + (e as Error).message);
        } finally {
            setLoading(false);
        }
    };

    const filtered = history.filter(r => {
        if (filterMonth && !r.pay_period_month.toLowerCase().includes(filterMonth.toLowerCase())) return false;
        if (filterEmployee && !r.employee_name?.toLowerCase().includes(filterEmployee.toLowerCase())) return false;
        return true;
    });

    return (
        <div className="bg-white rounded-lg shadow border border-gray-200">
            {/* Filters */}
            <div className="p-4 border-b border-gray-100 flex gap-4">
                {isAdmin && (
                    <input
                        type="text"
                        placeholder="Search by Employee..."
                        className="border rounded px-3 py-2 text-sm"
                        value={filterEmployee}
                        onChange={e => setFilterEmployee(e.target.value)}
                    />
                )}
                <select
                    className="border rounded px-3 py-2 text-sm"
                    value={filterMonth}
                    onChange={e => setFilterMonth(e.target.value)}
                >
                    <option value="">All Months</option>
                    {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map(m => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 text-gray-700 uppercase font-semibold">
                        <tr>
                            <th className="px-6 py-3">Employee</th>
                            <th className="px-6 py-3">Period</th>
                            <th className="px-6 py-3">Gross</th>
                            <th className="px-6 py-3">Deductions</th>
                            <th className="px-6 py-3">Net Salary</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr><td colSpan={7} className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : filtered.length === 0 ? (
                            <tr><td colSpan={7} className="px-6 py-4 text-center">No records found.</td></tr>
                        ) : filtered.map(r => (
                            <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <p className="font-medium text-gray-900">{r.employee_name}</p>
                                    <p className="text-xs text-gray-500">{r.designation}</p>
                                </td>
                                <td className="px-6 py-4">{r.pay_period_month} {r.pay_period_year}</td>
                                <td className="px-6 py-4">{r.gross_salary?.toLocaleString()}</td>
                                <td className="px-6 py-4 text-red-600">-{r.total_deductions?.toLocaleString()}</td>
                                <td className="px-6 py-4 font-bold text-green-700">{r.net_salary?.toLocaleString()}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${r.status === 'PAID' ? 'bg-green-100 text-green-700' :
                                        r.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                                            'bg-blue-100 text-blue-700'
                                        }`}>
                                        {r.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex gap-2">
                                        {r.file_url ? (
                                            <>
                                                <button
                                                    onClick={() => handleView(r)}
                                                    className="text-indigo-600 hover:text-indigo-800"
                                                    title="View Payslip"
                                                >
                                                    <EyeIcon className="w-5 h-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleDownload(r)}
                                                    className="text-gray-600 hover:text-gray-800"
                                                    title="Download Payslip"
                                                >
                                                    <ArrowDownTrayIcon className="w-5 h-5" />
                                                </button>
                                            </>
                                        ) : (
                                            isAdmin && (
                                                <button
                                                    onClick={() => handleRegenerate(r)}
                                                    className="text-orange-500 hover:text-orange-700 flex items-center gap-1 border border-orange-200 px-2 py-1 rounded hover:bg-orange-50 bg-white shadow-sm"
                                                    title="Regenerate PDF"
                                                >
                                                    <ArrowPathIcon className="w-4 h-4" />
                                                    <span className="text-xs font-semibold">Regenerate</span>
                                                </button>
                                            )
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default PayslipHistory;
