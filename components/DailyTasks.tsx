import React, { useState, SVGProps, useMemo } from 'react';
import type { Task } from '../types';
import {
    Search, Calendar, Filter, Plus, Clock,
    CheckCircle2, AlertCircle, X, ChevronDown,
    MoreVertical, Trash2
} from 'lucide-react';

interface DailyTasksProps {
    tasks: Task[];
    onAddTask: (task: Omit<Task, 'id' | 'created_at'>) => Promise<void>;
    onUpdateTaskStatus: (taskId: string, status: Task['status']) => Promise<void>;
    onUpdateTask: (taskId: string, updates: { description: string, priority: Task['priority'] }) => Promise<void>;
    userId: string;
}

const getPriorityColor = (priority: Task['priority']) => {
    switch (priority) {
        case 'high': return 'bg-red-50 text-red-700 border-red-200 ring-red-100';
        case 'medium': return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-100';
        case 'low': return 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-100';
    }
};

const getStatusColor = (status: Task['status']) => {
    return status === 'completed'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-gray-50 text-gray-700 border-gray-200';
};

const AddTaskModal: React.FC<{ onClose: () => void, onAdd: (task: Omit<Task, 'id' | 'created_at'>) => Promise<void>, userId: string }> = ({ onClose, onAdd, userId }) => {
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<Task['priority']>('medium');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!description.trim()) return;

        setIsSubmitting(true);
        try {
            await onAdd({
                user_id: userId,
                description,
                priority,
                duration: 'newly added',
                status: 'pending',
            });
            onClose();
        } catch (error) {
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all scale-100">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h2 className="text-lg font-bold text-gray-900">New Task</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 transition-colors text-gray-500">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    <div>
                        <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-1">What needs to be done?</label>
                        <textarea
                            id="description"
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm resize-none"
                            placeholder="e.g., Review quarterly reports..."
                            autoFocus
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Priority Level</label>
                        <div className="flex gap-3">
                            {(['low', 'medium', 'high'] as const).map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setPriority(p)}
                                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-all ${priority === p
                                        ? getPriorityColor(p) + ' ring-2 ring-offset-1 border-transparent'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                        }`}
                                >
                                    {p.charAt(0).toUpperCase() + p.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="pt-2 flex gap-3 justify-end">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-white text-gray-700 font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors">
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !description.trim()}
                            className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg shadow-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                        >
                            {isSubmitting ? 'Adding...' : <><Plus className="w-4 h-4" /> Add Task</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

const EditTaskModal: React.FC<{
    task: Task;
    onClose: () => void;
    onSave: (taskId: string, updates: { description: string, priority: Task['priority'] }) => Promise<void>;
}> = ({ task, onClose, onSave }) => {
    const [description, setDescription] = useState(task.description);
    const [priority, setPriority] = useState<Task['priority']>(task.priority);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!description) return;
        setLoading(true);
        try {
            await onSave(task.id, { description, priority });
            onClose();
        } catch (error) {
            console.error("Failed to save task", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h2 className="text-lg font-bold text-gray-900">Edit Task</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 transition-colors">
                        <X className="h-5 w-5 text-gray-500" />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    <div>
                        <label htmlFor="description_edit" className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                        <textarea
                            id="description_edit"
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Priority</label>
                        <div className="flex gap-3">
                            {(['low', 'medium', 'high'] as const).map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setPriority(p)}
                                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-all ${priority === p
                                        ? getPriorityColor(p) + ' ring-2 ring-offset-1 border-transparent'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                        }`}
                                >
                                    {p.charAt(0).toUpperCase() + p.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="pt-2 flex justify-end gap-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-white text-gray-700 font-medium rounded-lg border border-gray-300 hover:bg-gray-50">Cancel</button>
                        <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg shadow-sm hover:bg-blue-700 disabled:opacity-50">
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export const DailyTasks: React.FC<DailyTasksProps> = ({ tasks, onAddTask, onUpdateTaskStatus, onUpdateTask, userId }) => {
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    // Advanced Filters State
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
    const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
    const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week' | 'custom'>('all');
    const [customDateRange, setCustomDateRange] = useState<{ start: string, end: string }>({ start: '', end: '' });
    const [showFilters, setShowFilters] = useState(false);

    const filteredTasks = useMemo(() => {
        return tasks.filter(task => {
            // Search Filter
            if (searchQuery && !task.description.toLowerCase().includes(searchQuery.toLowerCase())) {
                return false;
            }

            // Status Filter
            if (statusFilter !== 'all' && task.status !== statusFilter) {
                return false;
            }

            // Priority Filter
            if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
                return false;
            }

            // Date Filter
            if (dateFilter !== 'all') {
                const taskDate = task.created_at ? new Date(task.created_at) : new Date(); // Fallback to now if missing
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                if (dateFilter === 'today') {
                    const tDate = new Date(taskDate);
                    tDate.setHours(0, 0, 0, 0);
                    if (tDate.getTime() !== today.getTime()) return false;
                } else if (dateFilter === 'yesterday') {
                    const yesterday = new Date(today);
                    yesterday.setDate(yesterday.getDate() - 1);
                    const tDate = new Date(taskDate);
                    tDate.setHours(0, 0, 0, 0);
                    if (tDate.getTime() !== yesterday.getTime()) return false;
                } else if (dateFilter === 'week') {
                    const weekAgo = new Date(today);
                    weekAgo.setDate(weekAgo.getDate() - 7);
                    if (taskDate < weekAgo) return false;
                } else if (dateFilter === 'custom') {
                    if (customDateRange.start) {
                        const start = new Date(customDateRange.start);
                        start.setHours(0, 0, 0, 0);
                        if (taskDate < start) return false;
                    }
                    if (customDateRange.end) {
                        const end = new Date(customDateRange.end);
                        end.setHours(23, 59, 59, 999);
                        if (taskDate > end) return false;
                    }
                }
            }

            return true;
        });
    }, [tasks, searchQuery, statusFilter, priorityFilter, dateFilter, customDateRange]);

    const completedCount = tasks.filter(t => t.status === 'completed').length;
    const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {/* Header / Stats Section */}
                <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                                Daily Tasks
                                <span className="text-sm font-medium px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
                                    {tasks.filter(t => t.status === 'pending').length} Pending
                                </span>
                            </h1>
                            <p className="text-sm text-gray-500 mt-1">Manage, prioritize, and track your daily work.</p>
                        </div>
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <button
                                onClick={() => setIsAddModalOpen(true)}
                                className="flex-1 md:flex-none justify-center items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all shadow-md shadow-blue-600/20 active:translate-y-0.5"
                            >
                                <Plus className="w-5 h-5" />
                                <span>Add Task</span>
                            </button>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                        <div className="flex justify-between text-sm font-medium mb-2">
                            <span className="text-gray-600">Completion Progress</span>
                            <span className="text-blue-600">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                            <div
                                className="bg-blue-600 h-2.5 rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

                {/* Toolbar & Filters */}
                <div className="p-4 border-b border-gray-100 bg-white">
                    <div className="flex flex-col xl:flex-row gap-4 justify-between">

                        {/* Search & Main Filter Toggle */}
                        <div className="flex gap-3 flex-1">
                            <div className="relative flex-1 max-w-md">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Search className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search tasks..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all sm:text-sm"
                                />
                            </div>
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 transition-colors font-medium text-sm ${showFilters ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                <Filter className="w-4 h-4" />
                                Filters
                                <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                            </button>
                        </div>

                        {/* Quick Status Tabs */}
                        <div className="flex p-1 bg-gray-100 rounded-xl self-start xl:self-auto">
                            {(['all', 'pending', 'completed'] as const).map(status => (
                                <button
                                    key={status}
                                    onClick={() => setStatusFilter(status)}
                                    className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${statusFilter === status
                                        ? 'bg-white text-gray-900 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    {status.charAt(0).toUpperCase() + status.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Expanded Filters Panel */}
                    {showFilters && (
                        <div className="mt-4 pt-4 border-t border-gray-100 grid md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in slide-in-from-top-2 fade-in">
                            {/* Priority Filter */}
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Priority</label>
                                <select
                                    value={priorityFilter}
                                    onChange={(e) => setPriorityFilter(e.target.value as any)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                                >
                                    <option value="all">All Priorities</option>
                                    <option value="high">High Priority</option>
                                    <option value="medium">Medium Priority</option>
                                    <option value="low">Low Priority</option>
                                </select>
                            </div>

                            {/* Date Preset Filter */}
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Time Period</label>
                                <select
                                    value={dateFilter}
                                    onChange={(e) => setDateFilter(e.target.value as any)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                                >
                                    <option value="all">Check All Time</option>
                                    <option value="today">Today</option>
                                    <option value="yesterday">Yesterday</option>
                                    <option value="week">Last 7 Days</option>
                                    <option value="custom">Custom Range...</option>
                                </select>
                            </div>

                            {/* Custom Date Range */}
                            {dateFilter === 'custom' && (
                                <>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Start Date</label>
                                        <input
                                            type="date"
                                            value={customDateRange.start}
                                            onChange={(e) => setCustomDateRange(prev => ({ ...prev, start: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">End Date</label>
                                        <input
                                            type="date"
                                            value={customDateRange.end}
                                            onChange={(e) => setCustomDateRange(prev => ({ ...prev, end: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Task List */}
                <div className="bg-gray-50/50 min-h-[400px]">
                    {filteredTasks.length > 0 ? (
                        <div className="divide-y divide-gray-100">
                            {filteredTasks.map(task => (
                                <div
                                    key={task.id}
                                    className={`group p-4 bg-white flex flex-col sm:flex-row gap-4 hover:bg-blue-50/30 transition-colors duration-200 ${task.status === 'completed' ? 'bg-gray-50/80' : ''}`}
                                >
                                    {/* Checkbox & Content */}
                                    <div className="flex items-start gap-4 flex-1">
                                        <button
                                            onClick={() => onUpdateTaskStatus(task.id, task.status === 'completed' ? 'pending' : 'completed')}
                                            className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all mt-0.5 ${task.status === 'completed'
                                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                                : 'border-gray-300 text-transparent hover:border-blue-400'
                                                }`}
                                        >
                                            <CheckCircle2 className="w-4 h-4" strokeWidth={3} />
                                        </button>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className={`font-semibold text-gray-900 leading-snug break-words ${task.status === 'completed' ? 'line-through text-gray-400' : ''}`}>
                                                    {task.description}
                                                </h3>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
                                                <span className={`px-2 py-0.5 rounded border ${getPriorityColor(task.priority)}`}>
                                                    {task.priority.toUpperCase()}
                                                </span>
                                                {task.created_at && (
                                                    <span className="flex items-center gap-1">
                                                        <Calendar className="w-3 h-3" />
                                                        {new Date(task.created_at).toLocaleDateString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    {task.status !== 'completed' && (
                                        <div className="flex items-center gap-2 self-end sm:self-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => setEditingTask(task)}
                                                className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-blue-600 transition-colors shadow-sm"
                                            >
                                                Edit
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                                {searchQuery ? <Search className="w-8 h-8 text-gray-300" /> : <CheckCircle2 className="w-8 h-8 text-green-100" />}
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">
                                {searchQuery ? 'No matching tasks found' : 'All caught up!'}
                            </h3>
                            <p className="text-gray-500 max-w-sm mx-auto">
                                {searchQuery
                                    ? `We couldn't find any tasks matching "${searchQuery}". Try adjusting your filters.`
                                    : "You have no tasks pending for the selected criteria. Add a new task to get started."}
                            </p>
                            {!searchQuery && (
                                <button
                                    onClick={() => setIsAddModalOpen(true)}
                                    className="mt-6 text-blue-600 font-semibold hover:underline"
                                >
                                    + Create New Task
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {isAddModalOpen && <AddTaskModal onClose={() => setIsAddModalOpen(false)} onAdd={onAddTask} userId={userId} />}
            {editingTask && <EditTaskModal task={editingTask} onClose={() => setEditingTask(null)} onSave={onUpdateTask} />}
        </>
    );
};