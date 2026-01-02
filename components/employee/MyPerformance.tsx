import React, { useState, useEffect } from 'react';
import {
    Target,
    TrendingUp,
    Award,
    MessageSquare,
    FileText,
    CheckCircle,
    Clock,
    AlertCircle,
    ChevronRight,
    Download
} from 'lucide-react';
import * as supabaseService from '../../services/supabaseService';
import type { PerformanceCycle, PerformanceGoal, PerformanceReview } from '../../types';

interface MyPerformanceProps {
    userId: string;
}

export const MyPerformance: React.FC<MyPerformanceProps> = ({ userId }) => {
    const [activeCycle, setActiveCycle] = useState<PerformanceCycle | null>(null);
    const [goals, setGoals] = useState<PerformanceGoal[]>([]);
    const [reviews, setReviews] = useState<PerformanceReview[]>([]);
    const [feedbacks, setFeedbacks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'goals' | 'reviews' | 'feedback'>('overview');

    // Goals Updating State
    const [editingGoal, setEditingGoal] = useState<string | null>(null);
    const [tempProgress, setTempProgress] = useState<number>(0);

    useEffect(() => {
        fetchData();
    }, [userId]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const cycle = await supabaseService.getActivePerformanceCycle();
            setActiveCycle(cycle);

            if (cycle) {
                const [goalsData, reviewsData] = await Promise.all([
                    supabaseService.getGoalsByEmployee(cycle.id, userId),
                    supabaseService.getReviewsByEmployee(cycle.id, userId)
                ]);
                setGoals(goalsData);
                setReviews(reviewsData);
            }

            const feedbackData = await supabaseService.getFeedbackByEmployee(userId);
            setFeedbacks(feedbackData);

        } catch (error) {
            console.error("Error fetching performance data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleProgressUpdate = async (goalId: string, newProgress: number) => {
        // Optimistic update
        const oldGoals = [...goals];
        const updatedGoals = goals.map(g => g.id === goalId ? { ...g, progress: newProgress } : g);
        setGoals(updatedGoals as any);
        setEditingGoal(null);

        try {
            await supabaseService.updateGoalProgress(goalId, newProgress);
        } catch (error) {
            console.error("Failed to update progress:", error);
            setGoals(oldGoals); // Revert
            alert("Failed to update progress.");
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading performance data...</div>;

    const calculateOverallProgress = () => {
        if (goals.length === 0) return 0;
        const totalWeight = goals.reduce((acc, g) => acc + (g.weight || 0), 0);
        if (totalWeight === 0) return goals.reduce((acc, g) => acc + (g.progress || 0), 0) / goals.length;

        const weightedProgress = goals.reduce((acc, g) => acc + ((g.progress || 0) * (g.weight || 0)), 0);
        return weightedProgress / totalWeight;
    };

    const StatusBadge = ({ status }: { status: string }) => {
        const colors: any = {
            'NOT_STARTED': 'bg-gray-100 text-gray-800',
            'IN_PROGRESS': 'bg-blue-100 text-blue-800',
            'COMPLETED': 'bg-green-100 text-green-800',
            'UNDER_REVIEW': 'bg-yellow-100 text-yellow-800'
        };
        return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colors[status] || 'bg-gray-100'}`}>{status.replace('_', ' ')}</span>;
    };

    return (
        <div className="space-y-6">
            {/* Header / Active Cycle */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <div className="flex justify-between items-start">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">My Performance</h2>
                        {activeCycle ? (
                            <div className="mt-2 flex items-center gap-4 text-sm text-gray-500">
                                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> Active Cycle: <span className="font-semibold text-gray-900">{activeCycle.name}</span></span>
                                <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded-full text-xs font-medium ring-1 ring-green-600/20">Active</span>
                                <span>End Date: {new Date(activeCycle.end_date).toLocaleDateString()}</span>
                            </div>
                        ) : (
                            <div className="mt-2 flex items-center gap-2 text-amber-600 bg-amber-50 px-3 py-1 rounded-lg w-fit">
                                <AlertCircle className="w-4 h-4" />
                                No active performance cycle found.
                            </div>
                        )}
                    </div>
                    {activeCycle && (
                        <div className="text-right">
                            <div className="text-sm text-gray-500 mb-1">Overall Progress</div>
                            <div className="flex items-end justify-end gap-2">
                                <span className="text-3xl font-bold text-primary-600">{Math.round(calculateOverallProgress())}%</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    {['overview', 'goals', 'reviews', 'feedback'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab as any)}
                            className={`${activeTab === tab
                                    ? 'border-primary-500 text-primary-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm capitalize`}
                        >
                            {tab}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Content */}
            {activeTab === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl p-6 text-white text-center">
                        <TrendingUp className="w-8 h-8 mx-auto mb-3 opacity-90" />
                        <div className="text-3xl font-bold mb-1">{goals.filter(g => g.status === 'COMPLETED').length} / {goals.length}</div>
                        <div className="text-primary-100 text-sm">Goals Completed</div>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border p-6 text-center">
                        <Target className="w-8 h-8 mx-auto mb-3 text-blue-500" />
                        <div className="text-3xl font-bold text-gray-900 mb-1">{goals.length}</div>
                        <div className="text-gray-500 text-sm">Total Assigned Goals</div>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border p-6 text-center">
                        <MessageSquare className="w-8 h-8 mx-auto mb-3 text-green-500" />
                        <div className="text-3xl font-bold text-gray-900 mb-1">{feedbacks.length}</div>
                        <div className="text-gray-500 text-sm">Feedback Received</div>
                    </div>

                    <div className="md:col-span-2 bg-white rounded-xl shadow-sm border p-6">
                        <h3 className="font-semibold text-gray-800 mb-4">Goal Progress Summary</h3>
                        <div className="space-y-4">
                            {goals.slice(0, 5).map(goal => (
                                <div key={goal.id}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="font-medium text-gray-700">{goal.title}</span>
                                        <span className="text-gray-500">{goal.progress}%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div className="bg-primary-600 h-2 rounded-full transition-all duration-500" style={{ width: `${goal.progress || 0}%` }}></div>
                                    </div>
                                </div>
                            ))}
                            {goals.length === 0 && <p className="text-gray-500 text-sm italic">No goals assigned yet.</p>}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'goals' && (
                <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Goal title</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Weight</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {goals.map((goal) => (
                                <tr key={goal.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="text-sm font-medium text-gray-900">{goal.title}</div>
                                        {goal.description && <div className="text-sm text-gray-500 truncate max-w-xs">{goal.description}</div>}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{goal.goal_type}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{goal.weight}%</td>
                                    <td className="px-6 py-4 whitespace-nowrap"><StatusBadge status={goal.status} /></td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {editingGoal === goal.id ? (
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    min="0" max="100"
                                                    value={tempProgress}
                                                    onChange={(e) => setTempProgress(Number(e.target.value))}
                                                    className="w-16 border rounded px-1 py-0.5 text-sm"
                                                />
                                                <button onClick={() => handleProgressUpdate(goal.id, tempProgress)} className="text-green-600 hover:text-green-800"><CheckCircle className="w-4 h-4" /></button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <div className="w-24 bg-gray-200 rounded-full h-2">
                                                    <div className="bg-primary-600 h-2 rounded-full" style={{ width: `${goal.progress || 0}%` }}></div>
                                                </div>
                                                <span className="text-xs text-gray-500">{goal.progress}%</span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        {goal.status !== 'COMPLETED' && activeCycle && (
                                            <button
                                                onClick={() => { setEditingGoal(goal.id); setTempProgress(goal.progress || 0); }}
                                                className="text-primary-600 hover:text-primary-900"
                                            >
                                                Update
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {goals.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500 italic">No goals found for this cycle.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'reviews' && (
                <div className="space-y-6">
                    {reviews.length > 0 ? reviews.map(review => (
                        <div key={review.id} className="bg-white rounded-xl shadow-sm border p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h4 className="font-bold text-gray-900">{review.review_type === 'SELF' ? 'Self Assessment' : 'Manager Review'}</h4>
                                    <p className="text-sm text-gray-500">Reviewed by {review.reviewer_name}</p>
                                </div>
                                <div className="flex flex-col items-end">
                                    <div className="bg-primary-50 text-primary-700 px-3 py-1 rounded-lg font-bold text-lg">
                                        {review.rating}/5.0
                                    </div>
                                    <span className="text-xs text-gray-500 mt-1">{new Date(review.created_at).toLocaleDateString()}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-4 rounded-lg">
                                <div>
                                    <h5 className="text-xs font-semibold uppercase text-gray-500 mb-2">Strengths</h5>
                                    <p className="text-sm text-gray-700">{review.strengths || 'N/A'}</p>
                                </div>
                                <div>
                                    <h5 className="text-xs font-semibold uppercase text-gray-500 mb-2">Improvements</h5>
                                    <p className="text-sm text-gray-700">{review.improvements || 'N/A'}</p>
                                </div>
                            </div>
                            {review.comments && (
                                <div className="mt-4">
                                    <h5 className="text-xs font-semibold uppercase text-gray-500 mb-2">Remarks</h5>
                                    <p className="text-sm text-gray-700 bg-white p-3 border rounded">{review.comments}</p>
                                </div>
                            )}
                        </div>
                    )) : (
                        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
                            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">No reviews published yet for this cycle.</p>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'feedback' && (
                <div className="space-y-4">
                    {feedbacks.map(item => (
                        <div key={item.id} className="bg-white p-4 rounded-lg border shadow-sm flex items-start gap-4">
                            <div className="flex-shrink-0">
                                {item.reviewer_avatar ? (
                                    <img src={item.reviewer_avatar} alt="" className="w-10 h-10 rounded-full" />
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold">
                                        {item.reviewer_name?.[0]}
                                    </div>
                                )}
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-center mb-1">
                                    <h5 className="font-semibold text-gray-900">{item.reviewer_name}</h5>
                                    <span className="text-xs text-gray-500">{new Date(item.created_at).toLocaleDateString()}</span>
                                </div>
                                <span className={`inline-block px-1.5 py-0.5 text-xs rounded mb-2 ${item.category === 'Praise' ? 'bg-green-100 text-green-800' :
                                        item.category === 'Improvement' ? 'bg-amber-100 text-amber-800' :
                                            'bg-gray-100 text-gray-800'
                                    }`}>{item.category}</span>
                                <p className="text-sm text-gray-700">{item.message}</p>
                            </div>
                        </div>
                    ))}
                    {feedbacks.length === 0 && (
                        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
                            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">No feedback received yet.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
