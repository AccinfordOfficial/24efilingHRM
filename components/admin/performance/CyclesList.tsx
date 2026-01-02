import React, { useState, useEffect } from 'react';
import { PerformanceCycle } from '../../../types';
import * as supabaseService from '../../../services/supabaseService';
import { Plus, Edit2, Archive, CheckCircle, XCircle, Eye } from 'lucide-react';

interface CyclesListProps {
    onSelectCycle: (cycle: PerformanceCycle) => void;
}

export const CyclesList: React.FC<CyclesListProps> = ({ onSelectCycle }) => {
    const [cycles, setCycles] = useState<PerformanceCycle[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    // Form state
    const [formData, setFormData] = useState<Partial<PerformanceCycle>>({
        name: '',
        start_date: '',
        end_date: '',
        status: 'PLANNED',
        goal_type: 'OKR',
        score_scale: '1-5',
        visibility: 'ALL'
    });

    useEffect(() => {
        loadCycles();
    }, []);

    const loadCycles = async () => {
        setLoading(true);
        const data = await supabaseService.getPerformanceCycles();
        setCycles(data);
        setLoading(false);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await supabaseService.addPerformanceCycle(formData as any);
            setShowModal(false);
            loadCycles();
            setFormData({ name: '', start_date: '', end_date: '', status: 'PLANNED', goal_type: 'OKR' });
        } catch (err: any) {
            alert(err.message);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">Performance Cycles</h2>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                    <Plus className="w-4 h-4" /> Create Cycle
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={5} className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : cycles.length === 0 ? (
                            <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No cycles found. Create one to get started.</td></tr>
                        ) : (
                            cycles.map((cycle) => (
                                <tr key={cycle.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => onSelectCycle(cycle)}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900">{cycle.name}</div>
                                        {cycle.description && <div className="text-xs text-gray-500">{cycle.description}</div>}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {new Date(cycle.start_date).toLocaleDateString()} - {new Date(cycle.end_date).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                                            {cycle.goal_type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                            ${cycle.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                                                cycle.status === 'PLANNED' ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-gray-100 text-gray-800'}`}>
                                            {cycle.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button onClick={(e) => { e.stopPropagation(); onSelectCycle(cycle); }} className="text-blue-600 hover:text-blue-900 mr-3 inline-flex items-center gap-1">
                                            <Eye className="w-4 h-4" /> Details
                                        </button>
                                        <button onClick={(e) => { e.stopPropagation(); /* edit logic */ }} className="text-indigo-600 hover:text-indigo-900 mr-3"><Edit2 className="w-4 h-4" /></button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Create Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full p-6">
                        <h3 className="text-lg font-bold mb-4">Create Performance Cycle</h3>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Name</label>
                                <input required className="mt-1 block w-full border rounded-md p-2" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Q1 2026 Performance Review" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Start Date</label>
                                    <input type="date" required className="mt-1 block w-full border rounded-md p-2" value={formData.start_date} onChange={e => setFormData({ ...formData, start_date: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">End Date</label>
                                    <input type="date" required className="mt-1 block w-full border rounded-md p-2" value={formData.end_date} onChange={e => setFormData({ ...formData, end_date: e.target.value })} />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Details</label>
                                    <select className="mt-1 block w-full border rounded-md p-2" value={formData.goal_type} onChange={e => setFormData({ ...formData, goal_type: e.target.value as any })}>
                                        <option value="OKR">OKR</option>
                                        <option value="KPI">KPI</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Status</label>
                                    <select className="mt-1 block w-full border rounded-md p-2" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as any })}>
                                        <option value="PLANNED">Planned</option>
                                        <option value="ACTIVE">Active</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Create Cycle</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
