
import React, { useState, useEffect } from 'react';
import * as supabaseService from '../../services/supabaseService';
import type { Profile, SalaryStructure, PayrollRecord, PayrollItem } from '../../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CheckCircleIcon } from '@heroicons/react/24/solid';

interface RunPayrollWizardProps {
    onComplete: () => void;
    onCancel: () => void;
}

const STEPS = ['Select Employee', 'Attendance & Pay Period', 'Salary Structure', 'Review & Generate'];

const RunPayrollWizard: React.FC<RunPayrollWizardProps> = ({ onComplete, onCancel }) => {
    const [step, setStep] = useState(0);
    const [loading, setLoading] = useState(false);
    const [employees, setEmployees] = useState<Profile[]>([]);

    // State
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState<Profile | null>(null);
    const [salaryStructure, setSalaryStructure] = useState<SalaryStructure | null>(null);

    const [month, setMonth] = useState(new Date().toLocaleString('default', { month: 'long' }));
    const [year, setYear] = useState(new Date().getFullYear());

    const [attendanceStats, setAttendanceStats] = useState({ totalDays: 30, presentDays: 0, leaveDays: 0, lopDays: 0, lateDays: 0 });

    // Payroll Calc
    const [earnings, setEarnings] = useState<PayrollItem[]>([]);
    const [deductions, setDeductions] = useState<PayrollItem[]>([]);
    const [totals, setTotals] = useState({ gross: 0, deductions: 0, net: 0 });

    useEffect(() => {
        loadEmployees();
    }, []);

    const loadEmployees = async () => {
        const { data } = await supabaseService.supabase.from('profiles').select('*').eq('role', 'Employee'); // Adjust based on roles
        if (data) setEmployees(data);
    };

    // Step 1 -> 2
    const handleEmployeeSelect = async () => {
        if (!selectedEmployeeId) return;
        setLoading(true);
        try {
            const emp = employees.find(e => e.id === selectedEmployeeId) || null;
            setSelectedEmployee(emp);

            // Fetch Structure
            let struct = await supabaseService.getSalaryStructure(selectedEmployeeId);
            if (!struct) {
                // Initialize default
                struct = {
                    id: '', employee_id: selectedEmployeeId, basic_salary: 0, hra: 0, special_allowance: 0,
                    conveyance: 0, other_allowances: 0, pf_employee: 0, pf_employer: 0, esi_employee: 0,
                    esi_employer: 0, professional_tax: 0, tds: 0
                };
            }
            setSalaryStructure(struct);

            setStep(1);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    // Step 2 -> 3 (Handled by renderStepContent next button for now, logic below)

    // Fetch stats when entering Step 2 or changing dates
    useEffect(() => {
        if (step === 1 && selectedEmployeeId) {
            supabaseService.getMonthlyAttendanceStats(selectedEmployeeId, month, year).then(stats => {
                setAttendanceStats(s => ({ ...s, ...stats, lopDays: stats.totalDays - stats.presentDays - stats.leaveDays })); // Simple LOP logic: absent = lop
            });
        }
    }, [step, month, year, selectedEmployeeId]);


    // Calculation Logic (Effect)
    useEffect(() => {
        if (salaryStructure) {
            // Build Earnings
            const newEarnings: PayrollItem[] = [
                { id: '1', name: 'Basic Salary', amount: salaryStructure.basic_salary, type: 'EARNING' as any, payroll_id: '' },
                { id: '2', name: 'HRA', amount: salaryStructure.hra, type: 'EARNING' as any, payroll_id: '' },
                { id: '3', name: 'Special Allowance', amount: salaryStructure.special_allowance, type: 'EARNING' as any, payroll_id: '' },
                { id: '4', name: 'Conveyance', amount: salaryStructure.conveyance, type: 'EARNING' as any, payroll_id: '' },
                { id: '5', name: 'Other Allowances', amount: salaryStructure.other_allowances, type: 'EARNING' as any, payroll_id: '' },
            ].filter(i => i.amount > 0);

            // Calculate LOP Deduction
            const grossForLOP = salaryStructure.basic_salary + salaryStructure.hra + salaryStructure.special_allowance;
            const perDay = grossForLOP / (attendanceStats.totalDays || 30);
            const lopAmount = Math.round(perDay * attendanceStats.lopDays);
            
            // Late Deduction Rule: 3 Late Days = 1 Day Salary Deduction
            const latePenaltyDays = Math.floor((attendanceStats.lateDays || 0) / 3);
            const lateDeductionAmount = Math.round(latePenaltyDays * perDay);

            // Build Deductions
            const newDeductions: PayrollItem[] = [
                { id: 'd1', name: 'PF (Employee)', amount: salaryStructure.pf_employee, type: 'DEDUCTION' as any, payroll_id: '' },
                { id: 'd2', name: 'ESI (Employee)', amount: salaryStructure.esi_employee, type: 'DEDUCTION' as any, payroll_id: '' },
                { id: 'd3', name: 'Professional Tax', amount: salaryStructure.professional_tax, type: 'DEDUCTION' as any, payroll_id: '' },
                { id: 'd4', name: 'TDS', amount: salaryStructure.tds, type: 'DEDUCTION' as any, payroll_id: '' },
                { id: 'd5', name: 'LOP Deduction', amount: lopAmount, type: 'DEDUCTION' as any, payroll_id: '' },
                { id: 'd6', name: `Late Deduction (${attendanceStats.lateDays || 0} Late)`, amount: lateDeductionAmount, type: 'DEDUCTION' as any, payroll_id: '' },
            ].filter(i => i.amount > 0);

            setEarnings(newEarnings);
            setDeductions(newDeductions);

            const totalEarnings = newEarnings.reduce((sum, i) => sum + i.amount, 0);
            const totalDeductions = newDeductions.reduce((sum, i) => sum + i.amount, 0);
            setTotals({
                gross: totalEarnings,
                deductions: totalDeductions,
                net: totalEarnings - totalDeductions
            });
        }
    }, [salaryStructure, attendanceStats]);


    const handleGenerate = async () => {
        setLoading(true);
        try {
            // 1. Create Record
            const record: Partial<PayrollRecord> = {
                employee_id: selectedEmployeeId,
                pay_period_month: month,
                pay_period_year: year,
                total_working_days: attendanceStats.totalDays,
                present_days: attendanceStats.presentDays,
                leave_days: attendanceStats.leaveDays,
                lop_days: attendanceStats.lopDays,
                gross_salary: totals.gross,
                total_deductions: totals.deductions,
                net_salary: totals.net,
                status: 'GENERATED'
            };

            const id = await supabaseService.createPayrollRecord(record, earnings, deductions);

            // 2. Generate PDF
            const fullRecord = { ...record, id } as PayrollRecord;
            await generateAndUploadPDF(id, fullRecord, earnings, deductions, selectedEmployee!);

            setStep(3); // Success
        } catch (e) {
            console.error(e);
            alert("Error generating payroll: " + (e as Error).message);
        } finally {
            setLoading(false);
        }
    };

    const generateAndUploadPDF = async (
        payrollId: string,
        record: PayrollRecord,
        earnings: PayrollItem[],
        deductions: PayrollItem[],
        employee: Profile
    ) => {
        try {
            const { generatePayslipPDF } = await import('../../utils/payslipGenerator');
            const blob = await generatePayslipPDF(record, earnings, deductions, employee);
            const file = new File([blob], `payslip_${employee.employee_code || payrollId}.pdf`, { type: 'application/pdf' });

            const url = await supabaseService.savePayslipDocument(payrollId, file);
            console.log("Uploaded Payslip:", url);

            // Notify Employee
            await supabaseService.createNotification(
                employee.id,
                'Payslip Generated',
                `Your payslip for ${record.pay_period_month} ${record.pay_period_year} is now available.`,
                'info'
            );
        } catch (error) {
            console.error("PDF upload failed", error);
            // Warn user but don't crash flow (or do?) - It's better to know.
            alert("Payslip generated but PDF upload failed. Please try regenerating from History.");
        }
    }


    const renderStepContent = () => {
        switch (step) {
            case 0:
                return (
                    <div className="space-y-4">
                        <label className="block text-sm font-medium text-gray-700">Select Employee</label>
                        <select
                            className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
                            value={selectedEmployeeId}
                            onChange={(e) => setSelectedEmployeeId(e.target.value)}
                        >
                            <option value="">Select an employee...</option>
                            {employees.map(e => (
                                <option key={e.id} value={e.id}>{e.first_name} {e.last_name} ({e.employee_code || 'No ID'})</option>
                            ))}
                        </select>
                        <div className="flex justify-end mt-4">
                            <button onClick={handleEmployeeSelect} disabled={!selectedEmployeeId} className="bg-indigo-600 text-white px-4 py-2 rounded">Next</button>
                        </div>
                    </div>
                );
            case 1:
                return (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium">Month</label>
                                <select value={month} onChange={(e) => setMonth(e.target.value)} className="w-full border rounded p-2">
                                    {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map(m => <option key={m}>{m}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium">Year</label>
                                <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full border rounded p-2" />
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500">Total Days</label>
                                <input type="number" value={attendanceStats.totalDays} onChange={(e) => setAttendanceStats({ ...attendanceStats, totalDays: Number(e.target.value) })} className="w-full border rounded p-1" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500">Present Days</label>
                                <input type="number" value={attendanceStats.presentDays} disabled className="w-full border rounded p-1 bg-gray-100" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500">Leave Days</label>
                                <input type="number" value={attendanceStats.leaveDays} onChange={(e) => setAttendanceStats({ ...attendanceStats, leaveDays: Number(e.target.value) })} className="w-full border rounded p-1" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500">LOP Days</label>
                                <input type="number" value={attendanceStats.lopDays} onChange={(e) => setAttendanceStats({ ...attendanceStats, lopDays: Number(e.target.value) })} className="w-full border rounded p-1" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 text-red-500">Late Days (3 Late = 1 LOP)</label>
                                <input type="number" value={attendanceStats.lateDays} onChange={(e) => setAttendanceStats({ ...attendanceStats, lateDays: Number(e.target.value) })} className="w-full border rounded p-1" />
                            </div>
                        </div>

                        <div className="flex justify-between mt-4">
                            <button onClick={() => setStep(0)} className="text-gray-600">Back</button>
                            <button onClick={() => setStep(2)} className="bg-indigo-600 text-white px-4 py-2 rounded">Next</button>
                        </div>
                    </div>
                );
            case 2:
                return (
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Salary Structure Breakdown</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Earnings */}
                            <div className="border p-4 rounded-lg">
                                <h4 className="text-sm font-bold uppercase text-green-600 mb-2">Earnings</h4>
                                <div className="space-y-2">
                                    {earnings.map((e, idx) => (
                                        <div key={idx} className="flex justify-between text-sm">
                                            <span>{e.name}</span>
                                            <span className="font-semibold">{e.amount.toLocaleString()}</span>
                                        </div>
                                    ))}
                                    <div className="border-t pt-2 flex justify-between font-bold">
                                        <span>Total Earnings</span>
                                        <span>{totals.gross.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                            {/* Deductions */}
                            <div className="border p-4 rounded-lg">
                                <h4 className="text-sm font-bold uppercase text-red-600 mb-2">Deductions</h4>
                                <div className="space-y-2">
                                    {deductions.map((e, idx) => (
                                        <div key={idx} className="flex justify-between text-sm">
                                            <span>{e.name}</span>
                                            <span className="font-semibold">{e.amount.toLocaleString()}</span>
                                        </div>
                                    ))}
                                    <div className="border-t pt-2 flex justify-between font-bold">
                                        <span>Total Deductions</span>
                                        <span>{totals.deductions.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-indigo-50 p-4 rounded flex justify-between items-center">
                            <span className="text-lg font-bold text-indigo-900">Net Salary</span>
                            <span className="text-2xl font-extrabold text-indigo-600">{totals.net.toLocaleString()}</span>
                        </div>

                        <div className="flex justify-between mt-4">
                            <button onClick={() => setStep(1)} className="text-gray-600">Back</button>
                            <button onClick={handleGenerate} disabled={loading} className="bg-green-600 text-white px-6 py-2 rounded shadow-lg hover:bg-green-700">
                                {loading ? 'Generating...' : 'Confirm & Generate Payslip'}
                            </button>
                        </div>
                    </div>
                );
            case 3:
                return (
                    <div className="flex flex-col items-center justify-center space-y-4 py-8">
                        <CheckCircleIcon className="w-16 h-16 text-green-500" />
                        <h2 className="text-2xl font-bold text-gray-800">Payslip Generated Successfully!</h2>
                        <p className="text-gray-500 text-center">
                            The payslip for {selectedEmployee?.first_name} has been generated and stored.<br />
                            It is now visible in the employee portal.
                        </p>
                        <div className="flex gap-4 mt-6">
                            <button onClick={onComplete} className="bg-gray-100 text-gray-700 px-4 py-2 rounded">Close</button>
                            <button
                                onClick={() => {
                                    if (!selectedEmployee?.email) {
                                        alert("Employee email not found.");
                                        return;
                                    }
                                    const subject = `Payslip for ${month} ${year}`;
                                    const body = `Dear ${selectedEmployee.first_name},\n\nPlease find the details of your payslip for ${month} ${year} in your employee portal.\n\nBest regards,\nHR Team`;
                                    window.location.href = `mailto:${selectedEmployee.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                                }}
                                className="bg-indigo-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-indigo-700"
                            >
                                Share via Email
                            </button>
                            <button
                                onClick={() => {
                                    if (!selectedEmployee?.phone) {
                                        alert("Employee phone number not found.");
                                        return;
                                    }
                                    const message = `Hi ${selectedEmployee.first_name}, your payslip for ${month} ${year} is available in the employee portal.`;
                                    // Remove special chars from phone for wa.me link
                                    const cleanPhone = selectedEmployee.phone.replace(/\D/g, '');
                                    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
                                }}
                                className="bg-green-500 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-green-600"
                            >
                                Share via WhatsApp
                            </button>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-800">Run Payroll</h2>
                <div className="flex gap-2">
                    {STEPS.map((s, i) => (
                        <div key={s} className={`flex items-center gap-1 text-xs ${i === step ? 'font-bold text-indigo-600' : 'text-gray-400'}`}>
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center ${i === step ? 'bg-indigo-600 text-white' : i < step ? 'bg-green-500 text-white' : 'bg-gray-200'}`}>
                                {i < step ? '✓' : i + 1}
                            </span>
                            <span className="hidden sm:inline">{s}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="p-6">
                {renderStepContent()}
            </div>
        </div>
    );
};

export default RunPayrollWizard;
