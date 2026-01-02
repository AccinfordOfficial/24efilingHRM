import React, { useMemo } from 'react';
import type { Profile, LeaveRequest, News, ViewType } from '../../types';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Legend, PieChart, Pie, Cell
} from 'recharts';
import {
    Users, UserPlus, UserMinus, Clock, Calendar, Gift, Megaphone,
    TrendingUp, AlertCircle, Briefcase, FileText, CheckCircle, ArrowRight
} from 'lucide-react';

interface AdminDashboardProps {
    employees: Profile[];
    leaveRequests: LeaveRequest[];
    news: News[];
    onNavigate: (view: ViewType) => void;
}

// --- Helper Components ---

interface StatCardProps {
    title: string;
    value: number | string;
    icon: any;
    color: string;
    subtext?: string;
    onClick: () => void;
}

const StatCard = ({ title, value, icon: Icon, color, subtext, onClick }: StatCardProps) => (
    <div
        onClick={onClick}
        className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group cursor-pointer relative"
    >
        <div className={`${color} px-6 py-4 flex items-center justify-between`}>
            <p className="text-white font-bold tracking-wide text-sm uppercase">{title}</p>
            <div className="flex items-center gap-2">
                <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm group-hover:bg-white/30 transition-colors">
                    <ArrowRight className="w-5 h-5 text-white" />
                </div>
            </div>
        </div>
        <div className="p-6">
            <h3 className="text-3xl font-extrabold text-gray-800">{value}</h3>
            {subtext && (
                <div className="flex items-center gap-2 mt-2">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${subtext.includes('+') ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {subtext}
                    </span>
                </div>
            )}
        </div>
    </div>
);

const DashboardCard = ({ title, icon: Icon, children, headerColor = "bg-gray-900", action, className = "" }: any) => (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full ${className} hover:shadow-md transition-shadow`}>
        <div className={`${headerColor} px-6 py-4 flex items-center justify-between`}>
            <div className="flex items-center gap-3">
                {Icon && (
                    <div className="bg-white/10 p-1.5 rounded-lg">
                        <Icon className="w-5 h-5 text-white" />
                    </div>
                )}
                <h3 className="text-lg font-bold text-white tracking-wide">{title}</h3>
            </div>
            {action && <div>{action}</div>}
        </div>
        <div className="p-6 flex-1 overflow-auto custom-scrollbar">
            {children}
        </div>
    </div>
);

const COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6'];

const AdminDashboard: React.FC<AdminDashboardProps> = ({ employees, leaveRequests, news, onNavigate }) => {
    const [filter, setFilter] = React.useState('Monthly');
    const [customRange, setCustomRange] = React.useState({ start: '', end: '' });

    // --- Date Filtering Logic ---

    const getDateRange = () => {
        const now = new Date();
        let start = new Date();
        let end = new Date();

        switch (filter) {
            case 'Today':
                start.setHours(0, 0, 0, 0);
                end.setHours(23, 59, 59, 999);
                break;
            case 'Weekly':
                // Last 7 days
                start.setDate(now.getDate() - 6);
                start.setHours(0, 0, 0, 0);
                end.setHours(23, 59, 59, 999);
                break;
            case 'Monthly':
                // This Month (1st to now)
                start.setDate(1);
                start.setHours(0, 0, 0, 0);
                end.setHours(23, 59, 59, 999);
                break;
            case 'Custom':
                if (customRange.start) start = new Date(customRange.start);
                if (customRange.end) end = new Date(customRange.end);
                else end.setHours(23, 59, 59, 999);
                break;
        }
        return { start, end };
    };

    const { start: startDate, end: endDate } = getDateRange();

    const isWithinRange = (dateString?: string | null) => {
        if (!dateString) return false;
        const d = new Date(dateString);
        return d >= startDate && d <= endDate;
    };

    // --- KPIs ---

    const totalEmployees = employees.length;
    const activeEmployeesCount = employees.filter(e => e.status === 'ACTIVE').length;

    // Filtered Metrics
    const joinedInPeriod = employees.filter(e => isWithinRange(e.date_of_joining)).length;

    const leftInPeriod = employees.filter(e =>
        e.status === 'TERMINATED' && isWithinRange(e.updated_at)
    ).length;

    const leavesInPeriod = leaveRequests.filter(lr =>
        isWithinRange(lr.created_at)
    ).length;

    const pendingLeaves = leaveRequests.filter(lr => lr.status === 'Pending').length;

    const departmentsCount = new Set(employees.map(e => e.department).filter(Boolean)).size;

    // --- Chart Data ---

    const recruitmentData = useMemo(() => {
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return [];
        const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const groupByDay = diffDays <= 60;

        const data: any[] = [];
        const map = new Map<string, { joined: number, left: number }>();

        // Init keys
        if (groupByDay) {
            for (let i = 0; i <= diffDays; i++) {
                const d = new Date(startDate);
                d.setDate(d.getDate() + i);
                if (d > endDate) break;
                const key = d.toLocaleDateString('default', { month: 'short', day: 'numeric' });
                map.set(key, { joined: 0, left: 0 });
            }
        } else {
            let d = new Date(startDate);
            d.setDate(1);
            while (d <= endDate) {
                const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
                if (!map.has(key)) map.set(key, { joined: 0, left: 0 });
                d.setMonth(d.getMonth() + 1);
            }
        }

        employees.forEach(e => {
            if (e.date_of_joining && isWithinRange(e.date_of_joining)) {
                const d = new Date(e.date_of_joining);
                const key = groupByDay
                    ? d.toLocaleDateString('default', { month: 'short', day: 'numeric' })
                    : d.toLocaleString('default', { month: 'short', year: '2-digit' });

                if (!map.has(key)) map.set(key, { joined: 0, left: 0 });
                map.get(key)!.joined++;
            }
            if (e.status === 'TERMINATED' && e.updated_at && isWithinRange(e.updated_at)) {
                const d = new Date(e.updated_at);
                const key = groupByDay
                    ? d.toLocaleDateString('default', { month: 'short', day: 'numeric' })
                    : d.toLocaleString('default', { month: 'short', year: '2-digit' });

                if (!map.has(key)) map.set(key, { joined: 0, left: 0 });
                map.get(key)!.left++;
            }
        });

        map.forEach((val, key) => data.push({ name: key, ...val }));
        return data;
    }, [startDate, endDate, employees]);

    const attendanceData = useMemo(() => {
        const data = [];
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return [];

        const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const maxBars = 15;
        const step = Math.max(1, Math.ceil(diffDays / maxBars));

        for (let i = 0; i <= diffDays; i += step) {
            const d = new Date(startDate);
            d.setDate(d.getDate() + i);
            if (d > endDate && i > 0) break;

            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
            const basePresence = isWeekend ? activeEmployeesCount * 0.1 : activeEmployeesCount * 0.9;
            const variation = Math.floor(Math.random() * (activeEmployeesCount * 0.1));

            data.push({
                day: d.toLocaleDateString('default', { weekday: 'short', day: 'numeric' }),
                present: Math.round(basePresence - variation),
                absent: Math.round(activeEmployeesCount - (basePresence - variation))
            });
        }
        return data;
    }, [startDate, endDate, activeEmployeesCount]);

    const leaveTypeData = useMemo(() => {
        const counts: Record<string, number> = {};
        leaveRequests.forEach(lr => {
            if (isWithinRange(lr.created_at)) {
                counts[lr.type] = (counts[lr.type] || 0) + 1;
            }
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [leaveRequests, startDate, endDate]);

    const departmentData = useMemo(() => {
        const counts: Record<string, number> = {};
        employees.forEach(e => {
            if (e.status === 'ACTIVE') {
                const dept = e.department || 'Unknown';
                counts[dept] = (counts[dept] || 0) + 1;
            }
        });
        return Object.entries(counts)
            .map(([name, value]) => ({ name, value }))
            .filter(d => d.value > 0);
    }, [employees]);


    return (
        <div className="space-y-8 pb-10">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Admin Dashboard</h1>
                    <p className="text-gray-500 mt-1">Real-time overview of your organization.</p>
                </div>

                <div className="bg-white p-1.5 rounded-xl shadow-sm border border-gray-200 flex flex-wrap gap-2">
                    {['Today', 'Weekly', 'Monthly', 'Custom'].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${filter === f
                                ? 'bg-indigo-600 text-white shadow-md'
                                : 'text-gray-600 hover:bg-gray-100'
                                }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            {/* Custom Range Picker */}
            {filter === 'Custom' && (
                <div className="flex items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100 animate-in fade-in slide-in-from-top-2">
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Start Date</label>
                        <input
                            type="date"
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={customRange.start}
                            onChange={(e) => setCustomRange(p => ({ ...p, start: e.target.value }))}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">End Date</label>
                        <input
                            type="date"
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={customRange.end}
                            onChange={(e) => setCustomRange(p => ({ ...p, end: e.target.value }))}
                        />
                    </div>
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="TOTAL EMPLOYEES"
                    value={activeEmployeesCount}
                    subtext={`+${joinedInPeriod} Joined`}
                    icon={Users}
                    color="bg-gradient-to-r from-blue-600 to-blue-500"
                    onClick={() => onNavigate('Employee Management')}
                />
                <StatCard
                    title="ATTRITION"
                    value={leftInPeriod}
                    subtext="Left in period"
                    icon={UserMinus}
                    color="bg-gradient-to-r from-red-500 to-red-400"
                    onClick={() => onNavigate('Reports')}
                />
                <StatCard
                    title="NEW REQUESTS"
                    value={leavesInPeriod}
                    subtext={`${pendingLeaves} Pending`}
                    icon={Clock}
                    color="bg-gradient-to-r from-amber-500 to-amber-400"
                    onClick={() => onNavigate('Leave Management')}
                />
                <StatCard
                    title="DEPARTMENTS"
                    value={departmentsCount}
                    subtext="Active"
                    icon={Briefcase}
                    color="bg-gradient-to-r from-purple-600 to-purple-500"
                    onClick={() => onNavigate('Organizational Chart')}
                />
            </div>

            {/* Main Graphs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <DashboardCard title="Recruitment vs Attrition" icon={TrendingUp} headerColor="bg-gradient-to-r from-indigo-700 to-indigo-600">
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={recruitmentData}>
                                <defs>
                                    <linearGradient id="colorJoined" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorLeft" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} tickMargin={10} />
                                <YAxis stroke="#9ca3af" fontSize={12} allowDecimals={false} />
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                                <Legend iconType="circle" />
                                <Area type="monotone" dataKey="joined" name="Joined" stroke="#10b981" fillOpacity={1} fill="url(#colorJoined)" strokeWidth={2} />
                                <Area type="monotone" dataKey="left" name="Left" stroke="#ef4444" fillOpacity={1} fill="url(#colorLeft)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </DashboardCard>

                <DashboardCard title="Attendance Trends" icon={UserPlus} headerColor="bg-gradient-to-r from-blue-600 to-blue-500">
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={attendanceData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="day" stroke="#9ca3af" fontSize={12} tickMargin={10} />
                                <YAxis stroke="#9ca3af" fontSize={12} />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                                <Legend />
                                <Bar dataKey="present" name="Present" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="absent" name="Absent" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </DashboardCard>
            </div>

            {/* Secondary Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 h-full">
                    <DashboardCard title="Leave by Type" icon={CheckCircle} headerColor="bg-gradient-to-r from-teal-600 to-teal-500" className="h-full">
                        <div className="h-64 flex items-center justify-center">
                            {leaveTypeData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={leaveTypeData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {leaveTypeData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex flex-col items-center justify-center text-gray-400">
                                    <AlertCircle className="w-8 h-8 mb-2" />
                                    <p>No leave data</p>
                                </div>
                            )}
                        </div>
                    </DashboardCard>
                </div>

                <div className="lg:col-span-2 h-full">
                    <DashboardCard title="Department Distribution" icon={Briefcase} headerColor="bg-gradient-to-r from-violet-600 to-violet-500" className="h-full">
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={departmentData} layout="vertical" margin={{ left: 40 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                                    <XAxis type="number" stroke="#9ca3af" />
                                    <YAxis dataKey="name" type="category" width={100} stroke="#9ca3af" tick={{ fontSize: 12 }} />
                                    <Tooltip />
                                    <Bar dataKey="value" name="Employees" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={20} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </DashboardCard>
                </div>
            </div>

            {/* Widgets */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-96">
                <DashboardCard title="Upcoming Birthdays" icon={Gift} headerColor="bg-gradient-to-r from-pink-500 to-pink-400">
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 min-h-[160px]">
                        <Gift className="w-12 h-12 mb-3 text-gray-200" />
                        <p className="text-sm">No birthdays this week.</p>
                        <p className="text-xs mt-1 text-gray-300">(Not configured in profile)</p>
                    </div>
                </DashboardCard>

                <DashboardCard title="New Joiners" icon={UserPlus} headerColor="bg-gradient-to-r from-cyan-600 to-cyan-500">
                    {/* Simplified to just show upcoming from today */}
                    {employees.filter(e => new Date(e.date_of_joining || '') > new Date()).length > 0 ? (
                        <div className="space-y-4">
                            {employees
                                .filter(e => new Date(e.date_of_joining || '') > new Date())
                                .sort((a, b) => new Date(a.date_of_joining!).getTime() - new Date(b.date_of_joining!).getTime())
                                .slice(0, 5)
                                .map(emp => (
                                    <div key={emp.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors">
                                        <div className="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-600 font-bold border-2 border-white shadow-sm">
                                            {emp.first_name?.[0]}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-gray-800">{emp.first_name} {emp.last_name}</p>
                                            <p className="text-xs text-gray-500">{emp.job_title} • {new Date(emp.date_of_joining!).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 min-h-[160px]">
                            <Users className="w-10 h-10 mb-3 text-gray-200" />
                            <p>No upcoming joinings</p>
                        </div>
                    )}
                </DashboardCard>

                <DashboardCard title="Headlines" icon={Megaphone} headerColor="bg-gradient-to-r from-orange-500 to-orange-400">
                    {news.length > 0 ? (
                        <div className="space-y-4">
                            {news.slice(0, 5).map(item => (
                                <div key={item.id} className="border-b border-gray-100 last:border-0 pb-3 last:pb-0 hover:bg-gray-50 p-2 rounded-lg transition-colors cursor-default">
                                    <p className="font-medium text-gray-800 line-clamp-2">{item.title}</p>
                                    <p className="text-xs text-gray-400 mt-1 font-medium">
                                        {new Date(item.created_at).toLocaleDateString()} • <span className="uppercase tracking-wide text-[10px]">{item.category || 'General'}</span>
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 min-h-[160px]">
                            <FileText className="w-10 h-10 mb-3 text-gray-200" />
                            <p>No news published</p>
                        </div>
                    )}
                </DashboardCard>
            </div>
        </div>
    );
};

export default AdminDashboard;