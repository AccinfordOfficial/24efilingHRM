import React, { useState } from 'react';
import { OnboardingDashboard } from './onboarding/OnboardingDashboard';
import { TemplateList } from './onboarding/TemplateList';
import { PlansList } from './onboarding/PlansList';
import { LayoutDashboard, FileText, Users } from 'lucide-react';

export const OnboardingAdmin: React.FC = () => {
    const [view, setView] = useState<'DASHBOARD' | 'TEMPLATES' | 'PLANS'>('DASHBOARD');

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Onboarding & Agenda</h2>
                <div className="flex bg-white rounded-lg p-1 shadow-sm border">
                    <button
                        onClick={() => setView('DASHBOARD')}
                        className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 ${view === 'DASHBOARD' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        <LayoutDashboard className="w-4 h-4" /> Dashboard
                    </button>
                    <button
                        onClick={() => setView('TEMPLATES')}
                        className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 ${view === 'TEMPLATES' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        <FileText className="w-4 h-4" /> Templates
                    </button>
                    <button
                        onClick={() => setView('PLANS')}
                        className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 ${view === 'PLANS' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        <Users className="w-4 h-4" /> Active Onboardings
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[600px] p-6">
                {view === 'DASHBOARD' && <OnboardingDashboard onViewPlans={() => setView('PLANS')} onViewTemplates={() => setView('TEMPLATES')} />}
                {view === 'TEMPLATES' && <TemplateList />}
                {view === 'PLANS' && <PlansList />}
            </div>
        </div>
    );
};