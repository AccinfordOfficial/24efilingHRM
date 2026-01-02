
import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase'; // Direct client or service? use service
import * as supabaseService from '../../services/supabaseService';
import type { Profile, PayrollRecord, PayrollItem } from '../../types';
import { PlusIcon, UserIcon, ArrowDownTrayIcon, ShareIcon } from '@heroicons/react/24/outline';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Subcomponents
import RunPayrollWizard from './RunPayrollWizard';
import PayslipHistory from './PayslipHistory';

const PaymentManagement: React.FC = () => {
    const [view, setView] = useState<'HISTORY' | 'WIZARD'>('HISTORY');

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Payment Management / Payroll</h1>
                    <p className="text-sm text-gray-500">Manage employee salaries and payslips</p>
                </div>
                {view === 'HISTORY' && (
                    <button
                        onClick={() => setView('WIZARD')}
                        className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                        <PlusIcon className="w-5 h-5" />
                        Run Payroll
                    </button>
                )}
                {view === 'WIZARD' && (
                    <button
                        onClick={() => setView('HISTORY')}
                        className="text-gray-600 hover:text-gray-800"
                    >
                        Back to History
                    </button>
                )}
            </div>

            {view === 'HISTORY' ? (
                <PayslipHistory />
            ) : (
                <RunPayrollWizard onComplete={() => setView('HISTORY')} onCancel={() => setView('HISTORY')} />
            )}
        </div>
    );
};

export default PaymentManagement;
