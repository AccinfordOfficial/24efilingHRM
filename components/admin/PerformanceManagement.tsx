import React, { useState } from 'react';
import { PerformanceCycle } from '../../types';
import { CyclesList } from './performance/CyclesList';
import { GoalsManager } from './performance/GoalsManager';

interface PerformanceManagementProps {
    cycles?: PerformanceCycle[]; // Keeping prop for compatibility but fetching internally mainly
}

export const PerformanceManagement: React.FC<PerformanceManagementProps> = () => {
    const [view, setView] = useState<'CYCLES' | 'GOALS'>('CYCLES');
    const [selectedCycle, setSelectedCycle] = useState<PerformanceCycle | null>(null);

    const handleSelectCycle = (cycle: PerformanceCycle) => {
        setSelectedCycle(cycle);
        setView('GOALS');
    };

    const handleBack = () => {
        setSelectedCycle(null);
        setView('CYCLES');
    };

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Performance Management</h1>
                <p className="text-gray-500">Manage cycles, goals, and reviews.</p>
            </div>

            {view === 'CYCLES' && (
                <CyclesList onSelectCycle={handleSelectCycle} />
            )}

            {view === 'GOALS' && selectedCycle && (
                <GoalsManager cycle={selectedCycle} onBack={handleBack} />
            )}
        </div>
    );
};
