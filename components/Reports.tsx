import React, { useMemo } from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer
} from 'recharts';
import * as XLSX from 'xlsx';
import type { Employee } from '../legacyTypes';
import type { LeaveRequest } from '../types';

interface ReportsProps {
    employees?: Employee[];
    leaveRequests?: LeaveRequest[];
}

export const Reports: React.FC<ReportsProps> = ({ employees = [], leaveRequests = [] }) => {
    // 1. Department Stats
    const deptStats = useMemo(() => {
        const counts: Record<string, number> = {};
        employees.forEach(e => {
            const d = e.department || 'Unassigned';
            counts[d] = (counts[d] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [employees]);

    // 2. Gender Diversity
    const genderStats = useMemo(() => {
        const counts: Record<string, number> = {};
        employees.forEach(e => {
            const g = e.gender || 'Not Specified';
            counts[g] = (counts[g] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [employees]);

    // 3. Leave Stats (By Type)
    const leaveStats = useMemo(() => {
        const counts: Record<string, number> = {};
        leaveRequests.forEach(l => {
            const type = l.type || 'Other';
            counts[type] = (counts[type] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [leaveRequests]);

    const handleExport = () => {
        const wb = XLSX.utils.book_new();

        // Employees Sheet
        const empData = employees.map(e => ({
            ID: e.employee_number || e.id,
            Name: `${e.first_name} ${e.last_name}`,
            Department: e.department,
            Role: e.role,
            Status: e.status
        }));
        const wsEmp = XLSX.utils.json_to_sheet(empData);
        XLSX.utils.book_append_sheet(wb, wsEmp, "Employees");

        // Leave Sheet
        const leaveData = leaveRequests.map(l => ({
            Employee: l.employee_name,
            Type: l.type,
            Days: l.days,
            Status: l.status,
            Date: l.created_at
        }));
        const wsLeave = XLSX.utils.json_to_sheet(leaveData);
        XLSX.utils.book_append_sheet(wb, wsLeave, "Leave Requests");

        XLSX.writeFile(wb, `HRM_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Reports & Analytics</h1>
                    <p className="text-gray-500">Overview of {employees.length} employees and {leaveRequests.length} leave requests.</p>
                </div>
                <button
                    onClick={handleExport}
                    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center gap-2"
                >
                    Export to Excel
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Department Chart */}
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="text-lg font-semibold mb-4">Employees by Department</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={deptStats}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="value" fill="#8884d8" name="Employees" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Diversity Chart */}
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="text-lg font-semibold mb-4">Gender Diversity</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={genderStats}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {genderStats.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Leave Stats Chart */}
                <div className="bg-white p-6 rounded-lg shadow-sm lg:col-span-2">
                    <h3 className="text-lg font-semibold mb-4">Leave Requests by Type</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={leaveStats} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" />
                                <YAxis dataKey="name" type="category" width={100} />
                                <Tooltip />
                                <Bar dataKey="value" fill="#82ca9d" name="Requests" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};