import React, { useState, useMemo } from 'react';
import type { Employee } from '../../legacyTypes';
import { Search, ZoomIn, ZoomOut, Plus, Minus } from 'lucide-react';

interface OrgChartViewProps {
    employees: Employee[];
    onViewProfile: (employee: Employee) => void;
}

interface TreeNode {
    employee: Employee;
    children: TreeNode[];
}

const EmployeeNode: React.FC<{ node: TreeNode; depth: number, onViewProfile: (employee: Employee) => void }> = ({ node, depth, onViewProfile }) => {
    const [expanded, setExpanded] = useState(true);

    return (
        <div className="flex flex-col items-center relative">
            {/* Node Card - Redesigned as ID Card */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 w-64 flex flex-col items-center relative z-10 transition-transform hover:scale-105 overflow-hidden">
                {/* Header Section */}
                <div className="w-full bg-[#1e3a8a] h-28 relative rounded-t-xl">
                    <div className="pt-2 flex justify-center">
                        <img src="/id-card-logo.png" alt="24eFiling" className="h-6 object-contain drop-shadow-sm" />
                    </div>
                </div>

                {/* Avatar */}
                <div className="absolute top-12">
                    <div className="h-20 w-20 rounded-full border-[3px] border-white/30 p-0.5">
                        <div className="h-full w-full rounded-full border-[2px] border-red-600 overflow-hidden bg-white">
                            {node.employee.avatar_url ? (
                                <img src={node.employee.avatar_url} alt="" className="h-full w-full object-cover" />
                            ) : (
                                <div className="h-full w-full flex items-center justify-center bg-gray-100 text-gray-500 font-bold">
                                    {node.employee.first_name[0]}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="mt-10 px-3 pb-3 text-center w-full">
                    <h3 className="font-bold text-gray-900 truncate text-sm">{node.employee.first_name} {node.employee.last_name}</h3>

                    {/* Red Pill Designation */}
                    <div className="mt-1 mx-auto px-3 py-0.5 bg-red-600 rounded-full inline-block max-w-full shadow-sm mb-2">
                        <p className="text-white text-[9px] font-bold tracking-wide uppercase truncate">{node.employee.job_title}</p>
                    </div>

                    <button
                        onClick={() => onViewProfile(node.employee)}
                        className="text-xs py-1 px-3 bg-white border border-indigo-100 text-indigo-600 font-bold rounded-lg hover:bg-indigo-50 transition-colors shadow-sm"
                    >
                        Profile
                    </button>

                    {/* Collapse Button inside/attached to card */}
                    {node.children.length > 0 && (
                        <button
                            onClick={() => setExpanded(!expanded)}
                            className={`absolute -bottom-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center text-white text-xs z-20 focus:outline-none transition-colors shadow-md ${expanded ? 'bg-[#1e3a8a] hover:bg-blue-900' : 'bg-red-600 hover:bg-red-700'}`}
                        >
                            {expanded ? <Minus className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        </button>
                    )}
                </div>
            </div>

            {/* Children Container */}
            {expanded && node.children.length > 0 && (
                <div className="flex pt-8 relative">
                    {/* Vertical Line from Parent to Connector Bar */}
                    <div className="absolute top-0 left-1/2 w-px h-8 bg-gray-300 -translate-x-1/2"></div>

                    {/* Horizontal Connector Bar */}
                    {node.children.length > 1 && (
                        <div className="absolute top-8 left-0 right-0 h-px bg-gray-300 mx-[calc(50%/var(--child-count))]">
                            {/* Only works if we know width, simpler: use pseudo elements in children */}
                        </div>
                    )}

                    <div className="flex space-x-8 px-4 relative">
                        {/* Horizontal Bar Logic: Render a bar covering all children centers */}
                        {node.children.length > 1 && (
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 h-px bg-gray-300" style={{ width: `calc(100% - 16rem)` }}></div> // Highly approximate
                        )}
                        {/* Better approach: flex row, each child has a top connector */}
                        {node.children.map((child, index) => (
                            <div key={child.employee.id} className="flex flex-col items-center relative">
                                {/* Connector Up */}
                                <div className={`w-px h-8 bg-gray-300 absolute -top-8 left-1/2 -translate-x-1/2`}></div>
                                {/* Horizontal connector segments */}
                                {node.children.length > 1 && (
                                    <>
                                        {index === 0 && <div className="absolute -top-8 left-1/2 w-1/2 h-px bg-gray-300"></div>} {/* Right half for first */}
                                        {index === node.children.length - 1 && <div className="absolute -top-8 right-1/2 w-1/2 h-px bg-gray-300"></div>} {/* Left half for last */}
                                        {index > 0 && index < node.children.length - 1 && <div className="absolute -top-8 w-full h-px bg-gray-300"></div>} {/* Full width for middle */}
                                    </>
                                )}
                                <EmployeeNode node={child} depth={depth + 1} onViewProfile={onViewProfile} />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export const OrgChartView: React.FC<OrgChartViewProps> = ({ employees, onViewProfile }) => {
    // 1. Build Tree
    const tree = useMemo(() => {
        if (!employees.length) return [];

        // Map ID -> Node
        const nodes: Record<string, TreeNode> = {};
        employees.forEach(emp => {
            nodes[emp.id] = { employee: emp, children: [] };
        });

        const roots: TreeNode[] = [];

        employees.forEach(emp => {
            const node = nodes[emp.id];
            // If has manager and manager is in list, add to parent
            // If manager_id is "N/A" or null or not found in list, it's a root (for this chart)
            if (emp.manager && emp.manager !== 'N/A' && nodes[emp.manager]) {
                nodes[emp.manager].children.push(node);
            } else {
                roots.push(node);
            }
        });

        // Sort roots by rank usually, but here alphabetical/random
        return roots;
    }, [employees]);

    return (
        <div className="bg-gray-50 min-h-[600px] rounded-xl border border-gray-100 p-8 overflow-auto flex justify-center items-start">
            {/* Simple controls */}
            <div className="fixed bottom-8 right-8 flex flex-col gap-2 z-50">
                <button className="p-2 bg-white rounded-lg shadow-md border hover:bg-gray-50"><ZoomIn className="w-5 h-5 text-gray-600" /></button>
                <button className="p-2 bg-white rounded-lg shadow-md border hover:bg-gray-50"><ZoomOut className="w-5 h-5 text-gray-600" /></button>
            </div>

            <div className="flex gap-16">
                {tree.map(root => (
                    <EmployeeNode key={root.employee.id} node={root} depth={0} onViewProfile={onViewProfile} />
                ))}
                {tree.length === 0 && <div className="text-gray-400">No employees found.</div>}
            </div>
        </div>
    );
};
