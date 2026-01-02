import React, { useMemo } from 'react';
import { LeaveType, LeaveRequest } from '../../types';
import { PieChart, Pie, Cell, Tooltip } from 'recharts'; // Assuming recharts is available as seen in package.json

interface LeaveBalanceProps {
    leaveTypes: LeaveType[];
    leaveRequests: LeaveRequest[];
}

export const LeaveBalance: React.FC<LeaveBalanceProps> = ({ leaveTypes, leaveRequests }) => {

    const balances = useMemo(() => {
        return leaveTypes.map(type => {
            const used = leaveRequests
                .filter(req => req.leave_type_id === type.id && req.status === 'Approved')
                .reduce((acc, req) => acc + (req.days || 0), 0);

            const pending = leaveRequests
                .filter(req => req.leave_type_id === type.id && req.status === 'Pending')
                .reduce((acc, req) => acc + (req.days || 0), 0);

            return {
                ...type,
                used,
                pending,
                remaining: Math.max(0, type.days_allowed - used)
            };
        });
    }, [leaveTypes, leaveRequests]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {balances.map(balance => {
                const percentage = Math.round((balance.used / balance.days_allowed) * 100) || 0;

                return (
                    <div key={balance.id} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h4 className="font-bold text-gray-900 text-lg">{balance.name}</h4>
                                <p className="text-sm text-gray-500">{balance.code}</p>
                            </div>
                            <div className="w-12 h-12 relative flex items-center justify-center">
                                {/* Simple circular progress using conic-gradient as fallback or lightweight alternative to heavy charts */}
                                <div
                                    className="absolute inset-0 rounded-full"
                                    style={{
                                        background: `conic-gradient(${balance.color || '#3B82F6'} ${percentage}%, #f3f4f6 0)`
                                    }}
                                ></div>
                                <div className="absolute inset-1 bg-white rounded-full flex items-center justify-center text-xs font-bold text-gray-700">
                                    {percentage}%
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-500">Allowed</span>
                                <span className="font-medium text-gray-900">{balance.days_allowed} Days</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-500">Used</span>
                                <span className="font-medium text-green-600">{balance.used} Days</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-500">Pending</span>
                                <span className="font-medium text-yellow-600">{balance.pending} Days</span>
                            </div>
                            <div className="pt-3 border-t border-gray-50 flex justify-between items-center">
                                <span className="text-sm font-semibold text-gray-700">Remaining</span>
                                <span className="text-lg font-bold" style={{ color: balance.color }}>{balance.remaining}</span>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};
