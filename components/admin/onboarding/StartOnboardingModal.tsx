// StartOnboardingModal.tsx
import React, { useState, useEffect } from 'react';
import * as supabaseService from '../../../services/supabaseService';
import { OnboardingTemplate, Profile } from '../../../types';
import { X, PlayCircle, Loader, AlertCircle } from 'lucide-react';

interface StartOnboardingModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export const StartOnboardingModal: React.FC<StartOnboardingModalProps> = ({ onClose, onSuccess }) => {
    const [employees, setEmployees] = useState<Profile[]>([]);
    const [templates, setTemplates] = useState<OnboardingTemplate[]>([]);

    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState('');

    const [loading, setLoading] = useState(false);
    const [initializing, setInitializing] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setInitializing(true);
        try {
            const [emps, tmpls] = await Promise.all([
                supabaseService.getAllProfiles(),
                supabaseService.getOnboardingTemplates()
            ]);
            setEmployees(emps);
            setTemplates(tmpls);
        } catch (error) {
            console.error(error);
        } finally {
            setInitializing(false);
        }
    };

    const handleStart = async () => {
        if (!selectedEmployee || !selectedTemplate) return;
        setLoading(true);
        try {
            await supabaseService.startOnboardingForEmployee(selectedEmployee, selectedTemplate);
            onSuccess();
        } catch (error: any) {
            alert("Failed to start onboarding: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (initializing) return <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"><Loader className="animate-spin text-white w-8 h-8" /></div>;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
                <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        <PlayCircle className="w-5 h-5 text-indigo-600" /> Start Onboarding
                    </h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-gray-500 hover:text-gray-800" /></button>
                </div>

                <div className="p-6 space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Select Employee</label>
                        <select
                            value={selectedEmployee}
                            onChange={e => setSelectedEmployee(e.target.value)}
                            className="w-full border rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="">-- Choose New Joiner --</option>
                            {employees.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                    {emp.first_name} {emp.last_name} ({emp.department || 'No Dept'})
                                </option>
                            ))}
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Select the employee who needs to be onboarded.</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Select Template</label>
                        <select
                            value={selectedTemplate}
                            onChange={e => setSelectedTemplate(e.target.value)}
                            className="w-full border rounded-lg p-2.5 bg-white focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="">-- Choose Onboarding Template --</option>
                            {templates.map(tmpl => (
                                <option key={tmpl.id} value={tmpl.id}>
                                    {tmpl.name} ({tmpl.task_count} tasks)
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedTemplate && (
                        <div className={`p-4 rounded-lg text-sm ${templates.find(t => t.id === selectedTemplate)?.task_count === 0 ? 'bg-red-50 text-red-800' : 'bg-blue-50 text-blue-800'}`}>
                            {templates.find(t => t.id === selectedTemplate)?.task_count === 0 ? (
                                <span className="flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4" />
                                    <strong>Warning:</strong> This template has no tasks. You cannot start onboarding with an empty template. Please delete it or add tasks in the Templates tab.
                                </span>
                            ) : (
                                <span>
                                    Selected template will assign <strong>{templates.find(t => t.id === selectedTemplate)?.task_count}</strong> initial tasks to this employee and relevant departments.
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg text-sm font-medium">Cancel</button>
                    <button
                        onClick={handleStart}
                        disabled={!selectedEmployee || !selectedTemplate || loading || templates.find(t => t.id === selectedTemplate)?.task_count === 0}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {loading && <Loader className="w-4 h-4 animate-spin" />}
                        Initialize Onboarding
                    </button>
                </div>
            </div>
        </div>
    );
};
