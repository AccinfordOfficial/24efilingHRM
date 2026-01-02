// PlansList.tsx
import React, { useState, useEffect } from 'react';
import { OnboardingPlan } from '../../../types';
import * as supabaseService from '../../../services/supabaseService';
import { StartOnboardingModal } from './StartOnboardingModal';
import { Play, CheckCircle, Clock } from 'lucide-react';

export const PlansList: React.FC = () => {
    const [plans, setPlans] = useState<OnboardingPlan[]>([]);
    const [loading, setLoading] = useState(true);
    const [showStartModal, setShowStartModal] = useState(false);

    useEffect(() => {
        loadPlans();
    }, []);

    const loadPlans = async () => {
        setLoading(true);
        try {
            const data = await supabaseService.getAllOnboardingPlans();
            setPlans(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Active Onboardings</h3>
                    <p className="text-sm text-gray-500">Track progress of new employees currently being onboarded.</p>
                </div>
                <button
                    onClick={() => setShowStartModal(true)}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 shadow-sm"
                >
                    <Play className="w-4 h-4" /> Start New Onboarding
                </button>
            </div>

            {showStartModal && (
                <StartOnboardingModal
                    onClose={() => setShowStartModal(false)}
                    onSuccess={() => { setShowStartModal(false); loadPlans(); }}
                />
            )}

            <div className="bg-white rounded-lg border overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Template</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start Date</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={5} className="text-center py-8">Loading...</td></tr>
                        ) : plans.length === 0 ? (
                            <tr><td colSpan={5} className="text-center py-8 text-gray-500">No active onboardings found.</td></tr>
                        ) : (
                            plans.map(plan => (
                                <tr key={plan.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{plan.employee_name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{plan.department || '-'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{plan.template_name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                        {new Date(plan.start_date).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit
                                            ${plan.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                                                plan.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                                            {plan.status === 'COMPLETED' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                            {plan.status.replace('_', ' ')}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
