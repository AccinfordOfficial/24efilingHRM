import React, { useEffect, useState } from 'react';
import type { OnboardingPlan, OnboardingTask } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { CheckCircle2, Circle, Clock, AlertTriangle, FileText } from 'lucide-react';

interface OnboardingProgressProps {
    plan: OnboardingPlan;
    onTaskUpdate: () => void;
}

export const OnboardingProgress: React.FC<OnboardingProgressProps> = ({ plan, onTaskUpdate }) => {
    const [tasks, setTasks] = useState<OnboardingTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

    useEffect(() => {
        if (plan) {
            loadTasks();
        }
    }, [plan]);

    const loadTasks = async () => {
        setLoading(true);
        try {
            const data = await supabaseService.getOnboardingTasksForPlan(plan.id);
            setTasks(data);
        } catch (error) {
            console.error("Failed to load onboarding tasks", error);
        } finally {
            setLoading(false);
        }
    };

    const handleTaskComplete = async (task: OnboardingTask) => {
        if (task.status === 'COMPLETED') return; // Already done

        setUpdatingTaskId(task.id);
        try {
            await supabaseService.updateOnboardingTask(task.id, {
                status: 'COMPLETED',
                // For MVP, we auto-set completed_at or logic in backend? 
                // Currently just status. Real app might ask for evidence here if needed.
            });
            await loadTasks(); // Reload local state
            onTaskUpdate(); // Notify parent
        } catch (error) {
            alert('Failed to update task');
        } finally {
            setUpdatingTaskId(null);
        }
    };

    const completedCount = tasks.filter(t => t.status === 'COMPLETED').length;
    const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

    return (
        <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
            <div className="flex justify-between items-end mb-4">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Onboarding: {plan.template_name || 'New Employee Checklist'}</h3>
                    <p className="text-sm text-gray-500">
                        Started on {new Date(plan.start_date).toLocaleDateString()}
                    </p>
                </div>
                <div className="text-right">
                    <span className="text-2xl font-bold text-indigo-600">{progressPercent}%</span>
                    <p className="text-xs text-gray-500">Completed</p>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-100 rounded-full h-2 mb-6">
                <div className="bg-indigo-600 h-2 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
            </div>

            <div className="space-y-3">
                {tasks.map((task) => {
                    const isDueSoon = new Date(task.due_date) < new Date(new Date().setDate(new Date().getDate() + 2)) && task.status !== 'COMPLETED';
                    const isOverdue = new Date(task.due_date) < new Date() && task.status !== 'COMPLETED';

                    return (
                        <div key={task.id} className={`flex items-start gap-4 p-4 rounded-lg border transition-colors ${task.status === 'COMPLETED' ? 'bg-gray-50 border-gray-100' : 'bg-white border-gray-200 hover:border-indigo-300'}`}>
                            <button
                                onClick={() => handleTaskComplete(task)}
                                disabled={task.status === 'COMPLETED' || updatingTaskId === task.id}
                                className={`mt-0.5 flex-shrink-0 transition-colors ${task.status === 'COMPLETED' ? 'text-green-500 cursor-default' : 'text-gray-300 hover:text-indigo-600'}`}
                            >
                                {task.status === 'COMPLETED' ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                            </button>

                            <div className="flex-1">
                                <h4 className={`font-medium ${task.status === 'COMPLETED' ? 'text-gray-500 line-through' : 'text-gray-900'}`}>{task.task_name}</h4>
                                {task.description && <p className="text-sm text-gray-500 mt-1">{task.description}</p>}

                                <div className="flex gap-4 mt-3 text-xs">
                                    <span className={`flex items-center gap-1 ${isOverdue ? 'text-red-600 font-medium' : isDueSoon ? 'text-orange-600' : 'text-gray-500'}`}>
                                        {isOverdue ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                        Due: {new Date(task.due_date).toLocaleDateString()}
                                    </span>
                                    {task.assigned_to_name && (
                                        <span className="text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                            Assigned to: {task.assigned_to_name}
                                        </span>
                                    )}
                                    {task.evidence_url && (
                                        <span className="text-blue-600 flex items-center gap-1">
                                            <FileText className="w-3 h-3" /> Evidence Attached
                                        </span>
                                    )}
                                </div>
                            </div>

                            {task.status !== 'COMPLETED' && (
                                <button
                                    onClick={() => handleTaskComplete(task)}
                                    className="px-3 py-1 text-sm bg-indigo-50 text-indigo-700 rounded hover:bg-indigo-100 font-medium whitespace-nowrap"
                                >
                                    Mark Done
                                </button>
                            )}
                        </div>
                    );
                })}

                {loading && <div className="text-center py-4 text-gray-500">Loading tasks...</div>}
                {!loading && tasks.length === 0 && <div className="text-center py-4 text-gray-500">No tasks found for this onboarding plan.</div>}
            </div>
        </div>
    );
};
