import React, { useState, useMemo, useCallback } from 'react';
import type { Employee } from '../legacyTypes';
import * as supabaseService from '../services/supabaseService';
import {
  Search,
  Filter,
  Download,
  Plus,
  MoreHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  User,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { DirectoryView } from './employee-management/DirectoryView';
import { OrgChartView } from './employee-management/OrgChartView';
import { EmployeeModal } from './employee-management/EmployeeModal';
import { DEPARTMENTS, JOB_TITLES } from '../data/organization';

// --- Types & Interfaces ---

interface EmployeeListProps {
  employees: Employee[];
  onAddEmployee: (employee: supabaseService.NewEmployeePayload) => Promise<void>;
  isAdmin: boolean;
  onSelectEmployee: (employee: Employee) => void;
  onDeleteEmployee?: (id: string) => Promise<void>;
}

// --- Helper Components ---

const Badge = ({ children, colorClass }: { children: React.ReactNode, colorClass: string }) => (
  <span className={`px-2.5 py-0.5 inline-flex text-xs font-semibold rounded-full ${colorClass}`}>
    {children}
  </span>
);

const FilterDropdown = ({
  label,
  value,
  options,
  onChange
}: {
  label: string,
  value: string,
  options: string[],
  onChange: (val: string) => void
}) => (
  <div className="relative">
    <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 hover:bg-white transition-colors cursor-pointer min-w-[160px]">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none bg-transparent border-none text-sm text-gray-700 w-full focus:outline-none cursor-pointer pr-4"
      >
        <option value="All">{label}</option>
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 pointer-events-none" />
    </div>
  </div>
);

// --- Main Component ---

export const EmployeeList: React.FC<EmployeeListProps> = ({ employees, onAddEmployee, isAdmin, onSelectEmployee, onDeleteEmployee }) => {
  // Tab State
  const [activeTab, setActiveTab] = useState<'team' | 'directory' | 'org'>('team');

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [officeFilter, setOfficeFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [jobTitleFilter, setJobTitleFilter] = useState('All');
  const [empTypeFilter, setEmpTypeFilter] = useState('All');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Selection State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // --- Derived Data ---

  const uniqueOffices = useMemo(() => Array.from(new Set(employees.map(e => e.location || 'N/A'))), [employees]);
  const uniqueDepts = useMemo(() => Array.from(new Set(employees.map(e => e.department || 'N/A'))), [employees]);
  const uniqueTitles = useMemo(() => Array.from(new Set(employees.map(e => e.job_title || 'N/A'))), [employees]);
  const uniqueTypes = useMemo(() => Array.from(new Set(employees.map(e => e.employment_type || 'N/A'))), [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter(e => {
      const matchesSearch =
        e.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.employee_number || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesOffice = officeFilter === 'All' || (e.location || 'N/A') === officeFilter;
      const matchesDept = deptFilter === 'All' || (e.department || 'N/A') === deptFilter;
      const matchesTitle = jobTitleFilter === 'All' || (e.job_title || 'N/A') === jobTitleFilter;
      const matchesType = empTypeFilter === 'All' || (e.employment_type || 'N/A') === empTypeFilter;

      return matchesSearch && matchesOffice && matchesDept && matchesTitle && matchesType;
    });
  }, [employees, searchTerm, officeFilter, deptFilter, jobTitleFilter, empTypeFilter]);

  // Pagination Logic
  const totalResults = filteredEmployees.length;
  const totalPages = Math.ceil(totalResults / pageSize);
  const paginatedEmployees = filteredEmployees.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(paginatedEmployees.map(e => e.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setOfficeFilter('All');
    setDeptFilter('All');
    setJobTitleFilter('All');
    setEmpTypeFilter('All');
    setCurrentPage(1);
  };

  const confirmDelete = async () => {
    if (!onDeleteEmployee) return;
    setIsDeleting(true);
    try {
      // Delete all selected employees
      for (const id of Array.from(selectedIds)) {
        await onDeleteEmployee(id);
      }
      setSelectedIds(new Set()); // Clear selection
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error("Delete failed", error);
      alert("Failed to delete some employees. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const getEmpTypeBadge = (type?: string) => {
    const t = type?.toUpperCase() || '';
    if (t.includes('FULL')) return <Badge colorClass="bg-green-100 text-green-700">Full time</Badge>;
    if (t.includes('PART')) return <Badge colorClass="bg-blue-100 text-blue-700">Part time</Badge>;
    if (t.includes('CONTRACT')) return <Badge colorClass="bg-gray-100 text-gray-700">Contractor</Badge>;
    if (t.includes('INTERN')) return <Badge colorClass="bg-yellow-100 text-yellow-700">Intern</Badge>;
    return <span className="text-gray-500 text-sm">{type || '-'}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header Area */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Employee Management</h1>

            {/* Tabs */}
            <div className="flex items-center gap-6 mt-4 border-b border-gray-200">
              <button
                onClick={() => setActiveTab('team')}
                className={`pb-3 text-sm font-medium transition-colors ${activeTab === 'team' ? 'text-red-600 border-b-2 border-red-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Team members
              </button>
              <button
                onClick={() => setActiveTab('directory')}
                className={`pb-3 text-sm font-medium transition-colors ${activeTab === 'directory' ? 'text-red-600 border-b-2 border-red-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Directory
              </button>
              <button
                onClick={() => setActiveTab('org')}
                className={`pb-3 text-sm font-medium transition-colors ${activeTab === 'org' ? 'text-red-600 border-b-2 border-red-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Org chart
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {activeTab === 'team' && selectedIds.size > 0 && isAdmin && (
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors shadow-sm"
              >
                <Trash2 className="w-4 h-4" />
                Delete ({selectedIds.size})
              </button>
            )}
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm">
              <Download className="w-4 h-4 text-red-500" />
              Download
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 rounded-lg text-sm font-medium text-white hover:bg-red-700 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add new
            </button>
          </div>
        </div>

        {/* Filters Area */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            {/* Search */}
            <div className="relative w-full lg:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
              />
            </div>

            {/* Dropdowns */}
            <div className="flex items-center gap-3 overflow-x-auto w-full pb-2 lg:pb-0 scrollbar-hide">
              <FilterDropdown label="All Offices" value={officeFilter} options={uniqueOffices} onChange={setOfficeFilter} />
              <FilterDropdown label="All Departments" value={deptFilter} options={uniqueDepts} onChange={setDeptFilter} />
              <FilterDropdown label="All Job Titles" value={jobTitleFilter} options={uniqueTitles} onChange={setJobTitleFilter} />
              <FilterDropdown label="All Employment Type" value={empTypeFilter} options={uniqueTypes} onChange={setEmpTypeFilter} />
            </div>

            {/* Clear Filters */}
            <button onClick={clearFilters} className="text-sm font-medium text-red-600 whitespace-nowrap hover:text-red-700">
              Clear filters
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      {activeTab === 'team' && (
        <div className="bg-gray-50 rounded-xl border border-gray-200 p-6 min-h-[600px] flex flex-col justify-between">
          {/* ID Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6 mb-8">
            {paginatedEmployees.map((employee) => (
              <div key={employee.id} className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 relative group flex flex-col h-full overflow-hidden border border-gray-100">
                {/* Selection Checkbox */}
                <div className="absolute top-3 right-3 z-20">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(employee.id)}
                    onChange={() => handleSelectOne(employee.id)}
                    className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shadow-sm bg-white"
                  />
                </div>

                {/* ID Card Header */}
                <div className="absolute top-0 left-0 right-0 h-[220px] bg-[#1e3a8a] rounded-t-xl z-0">
                  {/* Logo */}
                  <div className="pt-3 flex justify-center">
                    <img src="/id-card-logo.png" alt="24eFiling" className="h-10 object-contain drop-shadow-md" />
                  </div>

                  {/* Avatar */}
                  <div className="mt-3 flex justify-center">
                    <div className="h-28 w-28 rounded-full border-[3px] border-white/30 p-1">
                      <div className="h-full w-full rounded-full border-[3px] border-red-600 overflow-hidden bg-white">
                        {employee.avatar_url ? (
                          <img src={employee.avatar_url} alt={employee.first_name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center bg-gray-100 text-gray-500 text-3xl font-bold uppercase">
                            {employee.first_name?.[0]}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Name */}
                  <div className="mt-2 text-center">
                    <h3 className="text-lg font-bold text-white truncate px-4">{employee.first_name} {employee.last_name}</h3>
                  </div>

                  {/* Red Pill / Designation */}
                  <div className="mt-2 mx-auto px-4 py-0.5 bg-red-600 rounded-full inline-block max-w-[90%] flex justify-center items-center shadow-md">
                    <p className="text-white text-[10px] font-bold tracking-wide uppercase truncate mx-auto">{employee.job_title || 'Employee'}</p>
                  </div>
                </div>

                {/* Body Content - Pushed down to clear the blue header area */}
                <div className="mt-[220px] flex-1 flex flex-col p-6 pt-4">

                  {/* Info Grid */}
                  <div className="space-y-3 mt-2">
                    <div className="flex gap-4 items-center">
                      <div className="w-8 flex justify-center"><span className="text-xs font-bold text-gray-400 uppercase">ID</span></div>
                      <span className="text-sm font-medium text-gray-600">{employee.employee_number || '---'}</span>
                    </div>

                    <div className="flex gap-4 items-center">
                      <div className="w-8 flex justify-center">
                        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                      </div>
                      <span className="text-sm font-medium text-gray-600 truncate" title={employee.email}>{employee.email}</span>
                    </div>

                    <div className="flex gap-4 items-center">
                      <div className="w-8 flex justify-center">
                        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                      </div>
                      <span className="text-sm font-medium text-gray-600">{employee.phone || '9640361626'}</span>
                    </div>

                    <div className="flex gap-4 items-center">
                      <div className="w-8 flex justify-center">
                        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                      </div>
                      <span className="text-sm font-medium text-gray-600">{employee.location || 'Hyderabad'}</span>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className={`w-10 h-5 rounded-full flex items-center p-1 cursor-pointer transition-colors ${employee.status === 'Active' ? 'bg-blue-600' : 'bg-gray-300'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${employee.status === 'Active' ? 'translate-x-5' : ''}`}></div>
                      </div>
                      <span className={`text-xs font-semibold ${employee.status === 'Active' ? 'text-green-600' : 'text-gray-400'}`}>
                        {employee.status || 'Active'}
                      </span>
                    </div>

                    <div className="flex gap-3">
                      {isAdmin && (
                        <button
                          onClick={() => onSelectEmployee(employee)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Edit"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </button>
                      )}
                      {isAdmin && onDeleteEmployee && (
                        <button
                          onClick={() => {
                            setSelectedIds(new Set([employee.id]));
                            setIsDeleteModalOpen(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {paginatedEmployees.length === 0 && (
              <div className="col-span-full py-16 text-center text-gray-400 bg-white rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center">
                <User className="w-12 h-12 mb-4 text-gray-200" />
                <p className="text-lg font-medium text-gray-500">No employees found</p>
                <p className="text-sm text-gray-400">Try adjusting your filters</p>
              </div>
            )}
          </div>

          {/* Pagination and Selection Info */}
          <div className="mt-auto flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                onChange={handleSelectAll}
                checked={paginatedEmployees.length > 0 && selectedIds.size >= paginatedEmployees.length}
                className="rounded border-gray-300 text-indigo-600 w-4 h-4"
              />
              <div className="flex flex-col sm:flex-row gap-1 sm:gap-4 text-sm text-gray-500">
                <span>
                  Showing <span className="font-semibold text-gray-900">{filteredEmployees.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}</span> to <span className="font-semibold text-gray-900">{Math.min(currentPage * pageSize, totalResults)}</span> of <span className="font-semibold text-gray-900">{totalResults}</span>
                </span>
                {selectedIds.size > 0 && (
                  <span className="font-bold text-indigo-600">
                    {selectedIds.size} Selected
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-gray-200"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 hidden sm:flex">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === page
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100'
                      }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-gray-200"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'directory' && (
        <DirectoryView employees={filteredEmployees} onViewProfile={(employee) => isAdmin && onSelectEmployee(employee)} />
      )}

      {activeTab === 'org' && (
        <OrgChartView employees={filteredEmployees} onViewProfile={(employee) => isAdmin && onSelectEmployee(employee)} />
      )}

      {isAddModalOpen && (
        <EmployeeModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={onAddEmployee}
          mode="add"
          employees={employees}
        />
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex flex-col items-center text-center">
              <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center mb-4 text-red-600">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Employee{selectedIds.size > 1 ? 's' : ''}?</h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete {selectedIds.size} employee{selectedIds.size > 1 ? 's' : ''}? This action cannot be undone.
              </p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2 bg-red-600 rounded-lg text-white font-medium hover:bg-red-700 disabled:opacity-50 flex justify-center items-center"
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};