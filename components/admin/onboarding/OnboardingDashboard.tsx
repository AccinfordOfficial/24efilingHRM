// OnboardingDashboard.tsx
import React, { useState, useEffect } from 'react';
import * as supabaseService from '../../../services/supabaseService';
import { Users, FileCheck, AlertCircle, TrendingUp, BarChart2 } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface OnboardingDashboardProps {
    onViewPlans: () => void;
    onViewTemplates: () => void;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export const OnboardingDashboard: React.FC<OnboardingDashboardProps> = ({ onViewPlans, onViewTemplates }) => {
    const [stats, setStats] = useState({
        active: 0,
        completed: 0,
        overdue: 0,
        templates: 0
    });
    const [activity, setActivity] = useState<any[]>([]);
    const [deptStats, setDeptStats] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [basicStats, activityLog, deptData] = await Promise.all([
                    supabaseService.getOnboardingStats(),
                    supabaseService.getRecentOnboardingActivity(),
                    supabaseService.getOnboardingStatsByDepartment()
                ]);

                setStats(basicStats);
                setActivity(activityLog);
                setDeptStats(deptData);
            } catch (error) {
                console.error("Failed to fetch onboarding stats", error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return <div className="text-center py-20">Loading dashboard...</div>;

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div onClick={onViewPlans} className="bg-blue-50 p-6 rounded-xl border border-blue-100 cursor-pointer hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white rounded-lg text-blue-600 shadow-sm">
                            <Users className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-blue-900">Active Onboardings</p>
                            <h3 className="text-2xl font-bold text-blue-700">{stats.active}</h3>
                        </div>
                    </div>
                </div>

                <div className="bg-green-50 p-6 rounded-xl border border-green-100">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white rounded-lg text-green-600 shadow-sm">
                            <FileCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-green-900">Completed</p>
                            <h3 className="text-2xl font-bold text-green-700">{stats.completed}</h3>
                        </div>
                    </div>
                </div>

                <div className="bg-red-50 p-6 rounded-xl border border-red-100">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white rounded-lg text-red-600 shadow-sm">
                            <AlertCircle className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-red-900">Overdue Tasks</p>
                            <h3 className="text-2xl font-bold text-red-700">{stats.overdue}</h3>
                        </div>
                    </div>
                </div>

                <div onClick={onViewTemplates} className="bg-purple-50 p-6 rounded-xl border border-purple-100 cursor-pointer hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white rounded-lg text-purple-600 shadow-sm">
                            <FileCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-purple-900">Templates</p>
                            <h3 className="text-2xl font-bold text-purple-700">{stats.templates}</h3>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border rounded-xl p-6 min-h-[300px]">
                    <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-gray-500" /> Recent Activity
                    </h4>

                    <div className="space-y-4">
                        {activity.length === 0 ? (
                            <div className="text-center text-gray-400 py-8">No recent activity found.</div>
                        ) : (
                            activity.map((log: any) => (
                                <div key={log.id} className="flex items-start gap-3 text-sm pb-3 border-b border-gray-50 last:border-0">
                                    <div className="mt-1 w-2 h-2 rounded-full bg-blue-500 flex-shrink-0"></div>
                                    <div className="flex-1">
                                        <div className="font-medium text-gray-800">{log.message}</div>
                                        <div className="text-gray-500 text-xs flex justify-between mt-1">
                                            <span>{log.details}</span>
                                            <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="bg-white border rounded-xl p-6 min-h-[300px]">
                    <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <BarChart2 className="w-5 h-5 text-gray-500" /> Onboarding by Department
                    </h4>
                    {deptStats.length === 0 ? (
                        <div className="flex items-center justify-center h-48 text-gray-400">
                            No department data available.
                        </div>
                    ) : (
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={deptStats}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        fill="#8884d8"
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {deptStats.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
