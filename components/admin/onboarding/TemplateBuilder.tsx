// TemplateBuilder.tsx
import React, { useState, useEffect } from 'react';
import { OnboardingTemplate, OnboardingTemplateTask } from '../../../types';
import * as supabaseService from '../../../services/supabaseService';
import { ArrowLeft, Save, Plus, Trash, GripVertical } from 'lucide-react';

interface TemplateBuilderProps {
    templateId: string | null;
    onClose: () => void;
}

export const TemplateBuilder: React.FC<TemplateBuilderProps> = ({ templateId, onClose }) => {
    const [loading, setLoading] = useState(false);
    const [template, setTemplate] = useState<Partial<OnboardingTemplate>>({
        name: '',
        description: '',
        applicable_departments: []
    });
    const [tasks, setTasks] = useState<Partial<OnboardingTemplateTask>[]>([]);

    useEffect(() => {
        if (templateId) {
            loadTemplateData();
        } else {
            // Add one empty task to start with
            setTasks([{ task_name: '', description: '', assigned_role: 'Employee', due_days: 0, require_evidence: false }]);
        }
    }, [templateId]);

    const loadTemplateData = async () => {
        setLoading(true);
        try {
            const tmpl = await supabaseService.getOnboardingTemplate(templateId!);
            const tsk = await supabaseService.getTemplateTasks(templateId!);
            setTemplate(tmpl);
            setTasks(tsk);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!template.name) return alert("Template Name is required");
        if (tasks.length === 0) return alert("Add at least one task");

        setLoading(true);
        try {
            await supabaseService.saveOnboardingTemplate(template, tasks);
            onClose();
        } catch (error: any) {
            alert("Save failed: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddTask = () => {
        setTasks([...tasks, {
            task_name: '',
            description: '',
            assigned_role: 'Employee',
            due_days: 0,
            require_evidence: false
        }]);
    };

    const handleTaskChange = (index: number, field: keyof OnboardingTemplateTask, value: any) => {
        const newTasks = [...tasks];
        newTasks[index] = { ...newTasks[index], [field]: value };
        setTasks(newTasks);
    };

    const handleRemoveTask = (index: number) => {
        const newTasks = [...tasks];
        newTasks.splice(index, 1);
        setTasks(newTasks);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center border-b pb-4">
                <div className="flex items-center gap-4">
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
                        <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <h3 className="text-xl font-bold text-gray-900">{templateId ? 'Edit Template' : 'Create New Template'}</h3>
                </div>
                <button
                    onClick={handleSave}
                    disabled={loading}
                    className="bg-green-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 disabled:opacity-50"
                >
                    <Save className="w-4 h-4" /> Save Template
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Template Meta */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-gray-50 p-6 rounded-xl border space-y-4">
                        <h4 className="font-semibold text-gray-800">Basic Info</h4>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Template Name</label>
                            <input
                                type="text"
                                value={template.name}
                                onChange={e => setTemplate({ ...template, name: e.target.value })}
                                className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500"
                                placeholder="e.g. Sales Onboarding"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                value={template.description}
                                onChange={e => setTemplate({ ...template, description: e.target.value })}
                                className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500"
                                rows={3}
                                placeholder="Brief description..."
                            />
                        </div>
                    </div>
                </div>

                {/* Right Column: Tasks Editor */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex justify-between items-center">
                        <h4 className="font-semibold text-gray-800">Tasks Checklist ({tasks.length})</h4>
                        <button onClick={handleAddTask} className="text-indigo-600 text-sm font-medium hover:underline flex items-center gap-1">
                            <Plus className="w-4 h-4" /> Add Task
                        </button>
                    </div>

                    <div className="space-y-3">
                        {tasks.map((task, idx) => (
                            <div key={idx} className="bg-white border rounded-lg p-4 shadow-sm relative group transition-all hover:border-indigo-300">
                                <div className="grid grid-cols-12 gap-4 items-start">
                                    <div className="col-span-1 pt-3 text-center text-gray-400">
                                        <GripVertical className="w-5 h-5 cursor-move mx-auto" />
                                        <span className="text-xs">{idx + 1}</span>
                                    </div>
                                    <div className="col-span-11 grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="col-span-1 md:col-span-2">
                                            <input
                                                type="text"
                                                value={task.task_name}
                                                onChange={e => handleTaskChange(idx, 'task_name', e.target.value)}
                                                className="w-full font-medium border-b border-dashed border-gray-300 focus:border-indigo-500 py-1 bg-transparent focus:outline-none placeholder-gray-400"
                                                placeholder="Task Title (e.g. Upload ID Proof)"
                                            />
                                        </div>
                                        <div className="col-span-2">
                                            <input
                                                type="text"
                                                value={task.description || ''}
                                                onChange={e => handleTaskChange(idx, 'description', e.target.value)}
                                                className="w-full text-sm text-gray-600 border-none bg-gray-50 rounded p-2 focus:ring-1 focus:ring-indigo-200 placeholder-gray-400"
                                                placeholder="Instructions for the user..."
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs text-gray-500 block mb-1">Assigned Role</label>
                                            <select
                                                value={task.assigned_role}
                                                onChange={e => handleTaskChange(idx, 'assigned_role', e.target.value)}
                                                className="w-full text-sm border rounded p-1.5 bg-white"
                                            >
                                                <option value="Employee">Employee (Self)</option>
                                                <option value="Manager">Manager</option>
                                                <option value="HR">HR Dept</option>
                                                <option value="IT">IT Dept</option>
                                            </select>
                                        </div>
                                        <div className="flex gap-4">
                                            <div className="flex-1">
                                                <label className="text-xs text-gray-500 block mb-1">Due After (Days)</label>
                                                <input
                                                    type="number"
                                                    value={task.due_days}
                                                    onChange={e => handleTaskChange(idx, 'due_days', parseInt(e.target.value))}
                                                    className="w-full text-sm border rounded p-1.5"
                                                    min="0"
                                                />
                                            </div>
                                            <div className="flex items-center pt-5">
                                                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
                                                    <input
                                                        type="checkbox"
                                                        checked={task.require_evidence}
                                                        onChange={e => handleTaskChange(idx, 'require_evidence', e.target.checked)}
                                                        className="rounded text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    Require Proof
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleRemoveTask(idx)}
                                    className="absolute -right-2 -top-2 bg-white text-red-500 shadow-sm border rounded-full p-1 opacity-0 group-hover:opacity-100 hover:bg-red-50 transition-all"
                                >
                                    <Trash className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
