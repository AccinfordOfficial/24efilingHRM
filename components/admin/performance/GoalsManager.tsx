import React, { useState, useEffect } from 'react';
import { PerformanceCycle, PerformanceGoal, Profile } from '../../../types';
import * as supabaseService from '../../../services/supabaseService';
import { Plus, ChevronLeft, User, Calendar, Target } from 'lucide-react';

interface GoalsManagerProps {
    cycle: PerformanceCycle;
    onBack: () => void;
}

export const GoalsManager: React.FC<GoalsManagerProps> = ({ cycle, onBack }) => {
    const [goals, setGoals] = useState<PerformanceGoal[]>([]);
    const [employees, setEmployees] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    // Form State
    const [formData, setFormData] = useState<Partial<PerformanceGoal>>({
        title: '',
        description: '',
        owner_id: '',
        manager_id: '',
        weight: 25,
        target_value: '',
        start_date: cycle.start_date,
        end_date: cycle.end_date,
        visibility: 'TEAM',
        status: 'NOT_STARTED'
    } as any);

    useEffect(() => {
        loadData();
    }, [cycle.id]);

    const loadData = async () => {
        setLoading(true);
        const [goalsData, profilesData] = await Promise.all([
            supabaseService.getGoalsByCycle(cycle.id),
            supabaseService.getAllProfiles()
        ]);
        setGoals(goalsData);
        setEmployees(profilesData);
        setLoading(false);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.owner_id) return alert("Owner is required");

        // Auto-assign manager if not selected (based on profile)
        let managerId = formData.manager_id;
        if (!managerId) {
            const owner = employees.find(e => e.id === formData.owner_id);
            if (owner && owner.manager_id) managerId = owner.manager_id;
        }

        try {
            await supabaseService.createGoal({
                ...formData,
                cycle_id: cycle.id,
                manager_id: managerId || null, // Allow null if no manager
            } as any);
            setShowModal(false);
            loadData();
            // Reset form but keep dates
            setFormData({ ...formData, title: '', description: '', weight: 25, target_value: '' });
        } catch (err: any) {
            alert(err.message);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'COMPLETED': return 'bg-green-100 text-green-800';
            case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
            case 'UNDER_REVIEW': return 'bg-purple-100 text-purple-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                </button>
                <div>
                    <h2 className="text-xl font-bold text-gray-900">{cycle.name} - Goals</h2>
                    <p className="text-sm text-gray-500">Manage OKRs and Goals for this cycle</p>
                </div>
                <div className="ml-auto">
                    <button
                        onClick={() => setShowModal(true)}
                        className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                        <Plus className="w-4 h-4" /> Add Goal
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Goal / Objective</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Owner</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Weight</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={6} className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : goals.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">No goals defined yet.</td></tr>
                        ) : (
                            goals.map((goal) => (
                                <tr key={goal.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="text-sm font-medium text-gray-900">{goal.title}</div>
                                        {goal.target_value && <div className="text-xs text-gray-500 flex items-center mt-1"><Target className="w-3 h-3 mr-1" /> Target: {goal.target_value}</div>}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0 h-8 w-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                                                {goal.owner_name?.charAt(0)}
                                            </div>
                                            <div className="ml-3">
                                                <div className="text-sm font-medium text-gray-900">{goal.owner_name}</div>
                                                <div className="text-xs text-gray-500">Mgr: {goal.manager_name}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {goal.weight}%
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <div className="w-full bg-gray-200 rounded-full h-2.5 max-w-[100px]">
                                            <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: '0%' }}></div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(goal.status)}`}>
                                            {goal.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button className="text-indigo-600 hover:text-indigo-900">Details</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Create Goal Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-lg w-full p-6">
                        <h3 className="text-lg font-bold mb-4">Add Goal / OKR</h3>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Goal Title</label>
                                <input required className="mt-1 block w-full border rounded-md p-2" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="e.g. Increase Sales by 10%" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Description</label>
                                <textarea className="mt-1 block w-full border rounded-md p-2" rows={2} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Owner</label>
                                    <select required className="mt-1 block w-full border rounded-md p-2" value={formData.owner_id} onChange={e => setFormData({ ...formData, owner_id: e.target.value })}>
                                        <option value="">Select Employee</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Weight (%)</label>
                                    <input type="number" required className="mt-1 block w-full border rounded-md p-2" value={formData.weight} onChange={e => setFormData({ ...formData, weight: Number(e.target.value) })} />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Target Value</label>
                                    <input className="mt-1 block w-full border rounded-md p-2" value={formData.target_value} onChange={e => setFormData({ ...formData, target_value: e.target.value })} placeholder="e.g. $50k" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Visibility</label>
                                    <select className="mt-1 block w-full border rounded-md p-2" value={formData.visibility} onChange={e => setFormData({ ...formData, visibility: e.target.value as any })}>
                                        <option value="TEAM">Team</option>
                                        <option value="PRIVATE">Private</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Create Goal</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
