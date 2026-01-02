
import React, { useState, SVGProps, useEffect } from 'react';
import type { Employee, Task, LeaveRequest, Asset, Document } from '../../types';
import { EmployeeModal } from '../employee-management/EmployeeModal';
import * as supabaseService from '../../services/supabaseService';
import { X } from 'lucide-react';
import { AssignAssetModal } from '../assets/AssignAssetModal';
import { ReturnAssetModal } from '../assets/ReturnAssetModal';

type DetailTab = 'Personal' | 'Professional' | 'Documents' | 'Financial' | 'Assets' | 'History' | 'Account Settings' | 'Education';

interface EmployeeDetailViewProps {
    employee: Employee;
    tasks: Task[];
    leaveRequests: LeaveRequest[];
    assets: Asset[]; // Assigned assets
    onBack: () => void;
    onUpdate: (data: Partial<Employee>) => Promise<void>;
    allEmployees: Employee[];
    allAssets: Asset[]; // All assets for assignment
    allDocuments: Document[]; // All documents
    onRefreshData: () => void;
}

const getStatusColor = (status: Employee['status']) => {
    switch (status) {
        case 'Active': return 'bg-green-100 text-green-800';
        case 'On Leave': return 'bg-yellow-100 text-yellow-800';
        case 'Terminated': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

const getLeaveStatusColor = (status: LeaveRequest['status']) => {
    switch (status) {
        case 'Approved': return 'bg-green-100 text-green-800';
        case 'Pending': return 'bg-yellow-100 text-yellow-800';
        case 'Rejected': return 'bg-red-100 text-red-800';
    }
};

// Modal Helpers
const ModalBase: React.FC<{ onClose: () => void, title: string, children: React.ReactNode, maxWidth?: string }> = ({ onClose, title, children, maxWidth = 'max-w-md' }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className={`bg-white rounded-lg shadow-xl w-full ${maxWidth} overflow-hidden animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto`}>
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
                <h3 className="font-semibold text-gray-900">{title}</h3>
                <button onClick={onClose}><X className="w-5 h-5 text-gray-500 hover:text-gray-700" /></button>
            </div>
            {children}
        </div>
    </div>
);

export const EmployeeDetailView: React.FC<EmployeeDetailViewProps> = ({
    employee, tasks, leaveRequests, assets, onBack, onUpdate, allEmployees, allAssets, allDocuments, onRefreshData
}) => {
    const [activeTab, setActiveTab] = useState<DetailTab>('Personal');
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    // Tab specific modals
    const [isPersonalEditOpen, setIsPersonalEditOpen] = useState(false);
    const [isFinancialEditOpen, setIsFinancialEditOpen] = useState(false);
    const [isAssetAssignOpen, setIsAssetAssignOpen] = useState(false);
    const [isDocUploadOpen, setIsDocUploadOpen] = useState(false);
    const [selectedAssetId, setSelectedAssetId] = useState('');
    const [docFile, setDocFile] = useState<File | null>(null);
    const [docCategory, setDocCategory] = useState('Other');
    const [docTitle, setDocTitle] = useState('');

    const personalDocuments = allDocuments.filter(d => d.owner_id === employee.id);

    const handleAssignAsset = async () => {
        if (!selectedAssetId) return;
        try {
            await supabaseService.assignAsset(selectedAssetId, employee.id, new Date().toISOString().split('T')[0], 'Good', 'Assigned via Employee Detail');
            onRefreshData();
            setIsAssetAssignOpen(false);
            setSelectedAssetId('');
        } catch (e) {
            console.error(e);
            alert('Failed to assign asset');
        }
    };

    const handleUnassignAsset = async (assetId: string) => {
        if (!confirm('Are you sure you want to unassign this asset?')) return;
        try {
            // Using returnAsset to unassign, setting status back to 'in_stock'
            // returnAsset sequence: assetId, returnDate, condition, notes, status
            await supabaseService.returnAsset(assetId, new Date().toISOString().split('T')[0], 'Good', 'Unassigned by Admin', 'in_stock');
            onRefreshData();
        } catch (e) {
            console.error(e);
            alert('Failed to unassign asset');
        }
    };

    // State for custom category
    const [customCategory, setCustomCategory] = useState('');

    // Education Data
    const EDUCATION_LEVELS = [
        'SSC / 10th',
        'Inter / 12th',
        'Diploma',
        'Undergraduate (Degree)',
        'B.Tech / B.E',
        'Post Graduate (PG)',
        'Ph.D',
        'Other'
    ];

    const EDUCATION_COURSES: Record<string, string[]> = {
        'SSC / 10th': ['SSC', 'CBSE', 'ICSE', 'Other'],
        'Inter / 12th': ['MPC', 'BiPC', 'CEC', 'MEC', 'HEC', 'Other'],
        'Diploma': ['Civil', 'Mechanical', 'Electrical', 'Electronics', 'Computer Science', 'Other'],
        'Undergraduate (Degree)': ['B.Sc', 'B.Com', 'B.A', 'BBA', 'BCA', 'Other'],
        'B.Tech / B.E': ['CSE', 'ECE', 'EEE', 'Mechanical', 'Civil', 'IT', 'Chemical', 'Other'],
        'Post Graduate (PG)': ['M.Sc', 'M.Com', 'M.A', 'MBA', 'MCA', 'M.Tech', 'Other'],
        'Ph.D': ['Arts', 'Science', 'Engineering', 'Management', 'Other'],
        'Other': ['Other']
    };

    const [eduLevel, setEduLevel] = useState('');
    const [eduCourse, setEduCourse] = useState('');

    const handleUploadDocument = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!docFile) {
            alert("Please select a file to upload.");
            return;
        }

        const finalCategory = (docCategory === 'Other' && customCategory.trim()) ? customCategory.trim() : docCategory;

        let finalTitle = docTitle || docFile.name;

        if (docCategory === 'Education' && eduLevel && eduCourse) {
            const eduPrefix = `${eduLevel} - ${eduCourse}`;
            // If title is just the filename, prepend. If user typed a title, append or format.
            // Strategy: "Level - Course | Title"
            finalTitle = `${eduPrefix} | ${finalTitle}`;
        }

        try {
            // Get current user for uploaded_by
            const { data: { user } } = await supabaseService.supabase.auth.getUser();
            if (!user) throw new Error('You must be logged in to upload documents.');

            const url = await supabaseService.uploadDocumentFile(docFile);
            await supabaseService.uploadDocumentRecord({
                title: finalTitle,
                category: finalCategory as any,
                file_url: url,
                uploaded_by: user.id, // Fixed: Use actual UUID, not 'Admin' string
                owner_id: employee.id,
                access_level: 'Admin'
            });
            onRefreshData();
            setIsDocUploadOpen(false);
            setDocFile(null);
            setDocTitle('');
            setCustomCategory('');
            setDocCategory('Other');
            setEduLevel('');
            setEduCourse('');
        } catch (error: any) {
            console.error(error);
            alert(`Failed to upload document: ${error.message || 'Unknown error'}`);
        }
    };

    const handleDeleteDocument = async (id: string) => {
        if (!confirm('Delete this document?')) return;
        try {
            await supabaseService.deleteDocument(id);
            onRefreshData();
        } catch (e) {
            console.error(e);
            alert('Failed to delete document');
        }
    };

    // Assets State
    const [fetchedAssets, setFetchedAssets] = useState<Asset[]>([]);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [selectedAssetForReturn, setSelectedAssetForReturn] = useState<Asset | null>(null);

    useEffect(() => {
        if (activeTab === 'Assets') {
            supabaseService.getEmployeeAssets(employee.id).then(setFetchedAssets);
        }
    }, [activeTab, employee.id]);

    const renderTabContent = () => {
        switch (activeTab) {
            // ... (existing helper function code to match replacement context if needed, but sticking to structure)

            case 'Assets':
                return (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center">
                            <h4 className="text-lg font-medium text-gray-900">Assigned Assets</h4>
                            <button onClick={() => setIsAssignModalOpen(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">Assign Asset</button>
                        </div>
                        <div className="overflow-hidden border rounded-lg">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset Tag</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {fetchedAssets.length === 0 ? (
                                        <tr><td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">No assets assigned.</td></tr>
                                    ) : fetchedAssets.map(asset => (
                                        <tr key={asset.id}>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{asset.serial_no}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{asset.name}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{asset.category}</td>
                                            <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 py-1 text-xs rounded-full ${asset.status === 'assigned' || asset.status === 'Assigned' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100'}`}>{asset.status}</span></td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                <button
                                                    onClick={() => { setSelectedAssetForReturn(asset); setIsReturnModalOpen(true); }}
                                                    className="text-red-600 hover:text-red-900"
                                                >
                                                    Return
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            case 'Personal':
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                        <button onClick={() => setIsPersonalEditOpen(true)} className="absolute top-0 right-0 text-sm text-primary-600 hover:text-primary-800 font-medium">Edit Details</button>
                        <div className="space-y-4">
                            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Basic Information</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className="text-sm font-medium text-gray-500">First Name</label><p className="mt-1 text-sm text-gray-900">{employee.first_name}</p></div>
                                <div><label className="text-sm font-medium text-gray-500">Last Name</label><p className="mt-1 text-sm text-gray-900">{employee.last_name}</p></div>
                                <div><label className="text-sm font-medium text-gray-500">Email</label><p className="mt-1 text-sm text-gray-900">{employee.email}</p></div>
                                <div><label className="text-sm font-medium text-gray-500">Phone</label><p className="mt-1 text-sm text-gray-900">{employee.phone || 'N/A'}</p></div>
                                <div><label className="text-sm font-medium text-gray-500">Date of Birth</label><p className="mt-1 text-sm text-gray-900">{employee.date_of_birth || 'Not Specified'}</p></div>
                                <div><label className="text-sm font-medium text-gray-500">Gender</label><p className="mt-1 text-sm text-gray-900">{employee.gender || 'Not Specified'}</p></div>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Address & Emergency</h3>
                            <div className="space-y-3">
                                <div><label className="text-sm font-medium text-gray-500">Current Address</label><p className="mt-1 text-sm text-gray-900">{employee.current_address || 'N/A'}</p></div>
                                <div><label className="text-sm font-medium text-gray-500">Permanent Address</label><p className="mt-1 text-sm text-gray-900">{employee.permanent_address || 'N/A'}</p></div>
                                <div><label className="text-sm font-medium text-gray-500">Emergency Contact</label>
                                    <p className="mt-1 text-sm text-gray-900">
                                        {employee.emergency_contact_name ? `${employee.emergency_contact_name} (${employee.emergency_contact_relation || ''}) - ${employee.emergency_contact_phone || ''}` : 'N/A'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'Professional':
                return (
                    <div className="space-y-6 relative">
                        <button onClick={() => setIsEditModalOpen(true)} className="absolute top-0 right-0 text-sm text-primary-600 hover:text-primary-800 font-medium">Edit Employment</button>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div><label className="text-sm font-medium text-gray-500">Employee ID</label><p className="mt-1 text-sm text-gray-900 font-mono">{employee.employee_number || employee.id.substring(0, 8).toUpperCase()}</p></div>
                            <div><label className="text-sm font-medium text-gray-500">Date of Joining</label><p className="mt-1 text-sm text-gray-900">{new Date(employee.hire_date).toLocaleDateString()}</p></div>
                            <div><label className="text-sm font-medium text-gray-500">Department</label><p className="mt-1 text-sm text-gray-900">{employee.department}</p></div>
                            <div><label className="text-sm font-medium text-gray-500">Job Title</label><p className="mt-1 text-sm text-gray-900">{employee.job_title}</p></div>
                            <div><label className="text-sm font-medium text-gray-500">Reporting Manager</label><p className="mt-1 text-sm text-gray-900 text-primary-600 cursor-pointer hover:underline">
                                {allEmployees.find(e => e.id === employee.manager)?.first_name} {allEmployees.find(e => e.id === employee.manager)?.last_name}
                                {!employee.manager || employee.manager === 'N/A' ? 'No Manager Assigned' : ''}
                            </p></div>
                            <div><label className="text-sm font-medium text-gray-500">Employment Type</label><p className="mt-1 text-sm text-gray-900">{employee.employment_type || 'Full Time'}</p></div>
                            <div><label className="text-sm font-medium text-gray-500">Office Location</label><p className="mt-1 text-sm text-gray-900">{employee.location || 'N/A'}</p></div>
                        </div>
                        <div>
                            <h4 className="text-sm font-medium text-gray-500 mb-2">Probation Status</h4>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div className="bg-green-600 h-2.5 rounded-full" style={{ width: '100%' }}></div>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Completed</p>
                        </div>
                    </div>
                );
            case 'Documents':
                return (
                    <div className="space-y-6">
                        {personalDocuments.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="mx-auto h-12 w-12 text-gray-400">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                                    </svg>
                                </div>
                                <h3 className="mt-2 text-sm font-medium text-gray-900">No documents</h3>
                                <p className="mt-1 text-sm text-gray-500">Upload contracts, ID proofs, and offer letters here.</p>
                            </div>
                        ) : (
                            <div className="overflow-hidden border border-gray-200 rounded-lg">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Document Name</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Uploaded Date</th>
                                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {personalDocuments.map(doc => (
                                            <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="flex-shrink-0 h-8 w-8 text-blue-600 bg-blue-50 rounded flex items-center justify-center mr-3">
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                                        </div>
                                                        <div className="text-sm font-medium text-gray-900">{doc.title}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                                        {doc.category}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(doc.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <div className="flex justify-end gap-2">
                                                        <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-900 bg-blue-50 px-3 py-1 rounded-md text-xs">Download</a>
                                                        <button onClick={() => handleDeleteDocument(doc.id)} className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded-md text-xs">Delete</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <div className="flex justify-end">
                            <button onClick={() => setIsDocUploadOpen(true)} type="button" className="inline-flex items-center rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
                                <svg className="-ml-0.5 mr-1.5 h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                    <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
                                </svg>
                                Upload New Document
                            </button>
                        </div>
                    </div>
                );
            case 'Education':
                const eduDocuments = personalDocuments.filter(d => d.category === 'Education');
                return (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-medium text-gray-900">Education Documents</h3>
                            <button
                                onClick={() => { setDocCategory('Education'); setIsDocUploadOpen(true); }}
                                className="inline-flex items-center rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500"
                            >
                                <svg className="-ml-0.5 mr-1.5 h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
                                </svg>
                                Upload Certificate
                            </button>
                        </div>

                        {eduDocuments.length === 0 ? (
                            <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                                <div className="mx-auto h-12 w-12 text-gray-400">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.499 5.216 50.592 50.592 0 00-2.658.812m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
                                    </svg>
                                </div>
                                <h3 className="mt-2 text-sm font-medium text-gray-900">No education documents</h3>
                                <p className="mt-1 text-sm text-gray-500">Upload degrees, certificates, and diplomas.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {eduDocuments.map(doc => (
                                    <div key={doc.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow relative group">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-blue-50 p-2 rounded text-blue-600">
                                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                                </div>
                                                <div>
                                                    <h4 className="font-medium text-gray-900 truncate max-w-[150px]" title={doc.title}>{doc.title}</h4>
                                                    <p className="text-xs text-gray-500">{new Date(doc.created_at).toLocaleDateString()}</p>
                                                </div>
                                            </div>
                                            <button onClick={() => handleDeleteDocument(doc.id)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <div className="mt-4">
                                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="block w-full text-center py-2 bg-gray-50 hover:bg-gray-100 text-sm font-medium text-gray-700 rounded transition-colors">
                                                View Document
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            case 'Financial':
                return (
                    <div className="space-y-6 relative">
                        <button onClick={() => setIsFinancialEditOpen(true)} className="absolute top-0 right-0 text-sm text-primary-600 hover:text-primary-800 font-medium">Edit Financials</button>
                        <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
                            <h3 className="font-semibold text-gray-900 mb-4">Bank Account Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div><p className="text-gray-500">Bank Name</p><p className="font-medium">{employee.bank_name || 'N/A'}</p></div>
                                <div><p className="text-gray-500">Account Number</p><p className="font-mono">{employee.account_number || 'N/A'}</p></div>
                                <div><p className="text-gray-500">IFSC/Routing</p><p className="font-mono">{employee.ifsc_code || 'N/A'}</p></div>
                                <div><p className="text-gray-500">Account Holder</p><p className="font-medium">{employee.first_name} {employee.last_name}</p></div>
                            </div>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
                            <h3 className="font-semibold text-gray-900 mb-4">Tax Information</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div><p className="text-gray-500">PAN / Tax ID</p><p className="font-mono">{employee.pan_number || 'N/A'}</p></div>
                                <div><p className="text-gray-500">Tax Regime</p><p className="font-medium">{employee.tax_regime || 'N/A'}</p></div>
                            </div>
                        </div>
                    </div>
                );

            case 'History':
                return (
                    <div className="space-y-6">
                        <div>
                            <h3 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wide">Leave History</h3>
                            <div className="overflow-hidden border rounded-lg">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50"><tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Dates</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    </tr></thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {leaveRequests.length > 0 ? leaveRequests.map(req => (
                                            <tr key={req.id}>
                                                <td className="px-4 py-3 text-sm text-gray-800">{req.type}</td>
                                                <td className="px-4 py-3 text-sm text-gray-500">{new Date(req.start_date).toLocaleDateString()} - {new Date(req.end_date).toLocaleDateString()}</td>
                                                <td className="px-4 py-3"><span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getLeaveStatusColor(req.status)}`}>{req.status}</span></td>
                                            </tr>
                                        )) : (<tr><td colSpan={3} className="text-center py-4 text-xs text-gray-500">No leave history.</td></tr>)}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wide">Recent Tasks</h3>
                            <div className="space-y-2">
                                {tasks.length > 0 ? tasks.map(task => (
                                    <div key={task.id} className="p-3 border rounded bg-white flex justify-between items-center">
                                        <p className="text-sm text-gray-700">{task.description}</p>
                                        <span className="text-xs text-gray-500">{task.status}</span>
                                    </div>
                                )) : <div className="text-center py-4 text-xs text-gray-500 border border-dashed rounded">No active tasks.</div>}
                            </div>
                        </div>
                    </div>
                );
            case 'Account Settings':
                return (
                    <div className="space-y-8 max-w-2xl">
                        <div className="bg-white border rounded-lg p-6 shadow-sm">
                            <h3 className="text-lg font-medium text-gray-900 mb-4 border-b pb-2">Create Login Account</h3>
                            <p className="text-sm text-gray-500 mb-4">
                                Create a login account for this employee if they don't have one.
                                Please ensure the email matches their profile email ({employee.email}).
                            </p>
                            <form onSubmit={async (e) => {
                                e.preventDefault();
                                const formData = new FormData(e.currentTarget);
                                const email = formData.get('email') as string;
                                const password = formData.get('password') as string;
                                if (!email || !password) return alert("Email and Password required");
                                try {
                                    await supabaseService.adminCreateAccount(employee.id, email, password);
                                    alert("Account created successfully!");
                                } catch (error: any) {
                                    if (error.message.includes("Could not find the function") || error.message.includes("schema cache")) {
                                        alert("System Update Required: Please run the 'fix_account_and_interviews.sql' script in your Supabase SQL Editor to enable this feature.");
                                    } else {
                                        alert(error.message);
                                    }
                                }
                            }} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Email</label>
                                    <input name="email" type="email" defaultValue={employee.email} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2" required />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Password</label>
                                    <input name="password" type="password" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2" required minLength={6} placeholder="Min 6 characters" />
                                </div>
                                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 text-sm font-medium">Create Account</button>
                            </form>
                        </div>

                        <div className="bg-white border rounded-lg p-6 shadow-sm">
                            <h3 className="text-lg font-medium text-gray-900 mb-4 border-b pb-2">Update Credentials</h3>
                            <p className="text-sm text-gray-500 mb-4">
                                Update the login password for this employee.
                            </p>
                            <form onSubmit={async (e) => {
                                e.preventDefault();
                                const formData = new FormData(e.currentTarget);
                                const password = formData.get('new_password') as string;
                                if (!password) return;
                                try {
                                    await supabaseService.adminUpdatePassword(employee.id, password);
                                    alert("Password updated successfully!");
                                    (e.target as HTMLFormElement).reset();
                                } catch (error: any) {
                                    alert(error.message);
                                }
                            }} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">New Password</label>
                                    <input name="new_password" type="password" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2" required minLength={6} />
                                </div>
                                <button type="submit" className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-50 text-sm font-medium">Update Password</button>
                            </form>
                        </div>

                        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                            <h3 className="text-lg font-medium text-red-800 mb-4 border-b border-red-200 pb-2">Danger Zone</h3>
                            <p className="text-sm text-red-600 mb-4">
                                Removing access will prevent the employee from logging in. It does NOT delete their profile data.
                            </p>
                            <button
                                onClick={async () => {
                                    if (confirm("Are you sure you want to delete the login password? This will prevent login.")) {
                                        try {
                                            await supabaseService.adminDeletePassword(employee.id);
                                            alert("Password removed. Employee cannot login.");
                                        } catch (error: any) {
                                            alert(error.message);
                                        }
                                    }
                                }}
                                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm font-medium"
                            >
                                Delete Password / Remove Access
                            </button>
                        </div>
                    </div>
                );
        }
    }



    const PersonalEditForm = () => {
        const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            try {
                const formData = new FormData(e.currentTarget);
                const updates: any = Object.fromEntries(formData.entries());

                // Clean data
                if (updates.date_of_birth === '') updates.date_of_birth = null;
                // Add more cleaners if necessary, e.g. for numbers

                await onUpdate(updates);
                setIsPersonalEditOpen(false);
            } catch (error: any) {
                console.error("Failed to update profile:", error);
                alert(`Failed to save changes: ${error.message}`);
            }
        };
        return (
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Basic Info */}
                    <div className="space-y-4">
                        <h4 className="text-sm font-semibold text-primary-700 uppercase tracking-wider border-b pb-1">Basic Info</h4>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">First Name</label><input name="first_name" defaultValue={employee.first_name} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Last Name</label><input name="last_name" defaultValue={employee.last_name} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Gender</label><select name="gender" defaultValue={employee.gender} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500"><option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select></div>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Date of Birth</label><input type="date" name="date_of_birth" defaultValue={employee.date_of_birth} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                    </div>

                    {/* Contact */}
                    <div className="space-y-4">
                        <h4 className="text-sm font-semibold text-primary-700 uppercase tracking-wider border-b pb-1">Contact Info</h4>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Phone</label><input name="phone" defaultValue={employee.phone} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Current Address</label><textarea rows={3} name="current_address" defaultValue={employee.current_address} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Permanent Address</label><textarea rows={3} name="permanent_address" defaultValue={employee.permanent_address} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                    </div>

                    {/* Emergency */}
                    <div className="space-y-4">
                        <h4 className="text-sm font-semibold text-primary-700 uppercase tracking-wider border-b pb-1">Emergency Contact</h4>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Name</label><input name="emergency_contact_name" defaultValue={employee.emergency_contact_name} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Phone</label><input name="emergency_contact_phone" defaultValue={employee.emergency_contact_phone} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                        <div><label className="block text-xs font-medium text-gray-700 mb-1">Relation</label><input name="emergency_contact_relation" defaultValue={employee.emergency_contact_relation} className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500" /></div>
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t mt-4">
                    <button type="button" onClick={() => setIsPersonalEditOpen(false)} className="px-5 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm transition-colors">Cancel</button>
                    <button type="submit" className="px-5 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 shadow-sm transition-colors">Save Changes</button>
                </div>
            </form>
        )
    };

    const FinancialEditForm = () => {
        const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            await onUpdate(Object.fromEntries(formData.entries()));
            setIsFinancialEditOpen(false);
        };
        return (
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
                <div><label className="block text-sm font-medium">Bank Name</label><input name="bank_name" defaultValue={employee.bank_name} className="w-full border rounded p-2" /></div>
                <div><label className="block text-sm font-medium">Account Number</label><input name="account_number" defaultValue={employee.account_number} className="w-full border rounded p-2" /></div>
                <div><label className="block text-sm font-medium">IFSC Code</label><input name="ifsc_code" defaultValue={employee.ifsc_code} className="w-full border rounded p-2" /></div>
                <div><label className="block text-sm font-medium">PAN Number</label><input name="pan_number" defaultValue={employee.pan_number} className="w-full border rounded p-2" /></div>
                <div><label className="block text-sm font-medium">Tax Regime</label><select name="tax_regime" defaultValue={employee.tax_regime} className="w-full border rounded p-2"><option value="New Regime">New Regime</option><option value="Old Regime">Old Regime</option></select></div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setIsFinancialEditOpen(false)} className="px-4 py-2 border rounded">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Save</button>
                </div>
            </form>
        )
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mb-6">
                <button onClick={onBack} className="flex items-center text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors">
                    <ArrowLeftIcon className="h-4 w-4 mr-1" />
                    Back to Directory
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center">
                        <div className="w-32 h-32 rounded-full shadow-lg mb-4 flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary-500 to-primary-700 text-white">
                            {employee.avatar_url ? (
                                <img src={employee.avatar_url} alt={`${employee.first_name} ${employee.last_name}`} className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-4xl font-bold">{(employee.first_name || ' ').charAt(0)}{(employee.last_name || ' ').charAt(0)}</span>
                            )}
                        </div>
                        <h1 className="text-xl font-bold text-gray-900 text-center">{(employee.first_name || '')} {(employee.last_name || '')}</h1>
                        <p className="text-sm text-gray-500 text-center mb-3">{employee.job_title}</p>
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(employee.status)}`}>{employee.status}</span>
                        <div className="w-full mt-6 space-y-3 border-t pt-4">
                            <div className="flex justify-between text-sm"><span className="text-gray-500">ID</span><span className="font-mono text-gray-700">{employee.id.substring(0, 6)}..</span></div>
                            <div className="flex justify-between text-sm"><span className="text-gray-500">Dept</span><span className="text-gray-700">{employee.department}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-gray-500">Joined</span><span className="text-gray-700">{new Date(employee.hire_date).toLocaleDateString()}</span></div>
                        </div>
                        <div className="mt-6 w-full flex gap-2">
                            <button onClick={() => window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${employee.email}`, '_blank')} className="flex-1 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Message</button>
                            <button onClick={() => setIsEditModalOpen(true)} className="flex-1 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Edit</button>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-3">
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[600px]">
                        <div className="border-b border-gray-100 px-6 pt-2">
                            <nav className="flex -mb-px space-x-6 overflow-x-auto">
                                {(['Personal', 'Professional', 'Documents', 'Education', 'Financial', 'Assets', 'History', 'Account Settings'] as DetailTab[]).map(tab => (
                                    <button key={tab} onClick={() => setActiveTab(tab)} className={`whitespace-nowrap py-4 px-1 text-sm font-medium border-b-2 transition-all duration-200 ${activeTab === tab ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>{tab}</button>
                                ))}
                            </nav>
                        </div>
                        <div className="p-6">{renderTabContent()}</div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {isEditModalOpen && (
                <EmployeeModal
                    isOpen={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    onSubmit={async (data) => { await onUpdate(data); setIsEditModalOpen(false); }}
                    mode="edit"
                    initialData={employee}
                    employees={allEmployees}
                />
            )}

            {isPersonalEditOpen && <ModalBase onClose={() => setIsPersonalEditOpen(false)} title="Edit Personal Details" maxWidth="max-w-4xl"><PersonalEditForm /></ModalBase>}
            {isFinancialEditOpen && <ModalBase onClose={() => setIsFinancialEditOpen(false)} title="Edit Financial Details"><FinancialEditForm /></ModalBase>}
            {isAssignModalOpen && (
                <AssignAssetModal
                    isOpen={isAssignModalOpen}
                    onClose={() => setIsAssignModalOpen(false)}
                    employeeId={employee.id}
                    onSuccess={() => {
                        supabaseService.getEmployeeAssets(employee.id).then(setFetchedAssets);
                        // onRefreshData(); // Optional: if parent needs to know
                    }}
                />
            )}
            {isReturnModalOpen && selectedAssetForReturn && (
                <ReturnAssetModal
                    isOpen={isReturnModalOpen}
                    onClose={() => { setIsReturnModalOpen(false); setSelectedAssetForReturn(null); }}
                    asset={selectedAssetForReturn}
                    onSuccess={() => {
                        supabaseService.getEmployeeAssets(employee.id).then(setFetchedAssets);
                    }}
                />
            )}
            {isDocUploadOpen && (
                <ModalBase onClose={() => setIsDocUploadOpen(false)} title="Upload Document">
                    <form onSubmit={handleUploadDocument} className="p-4 space-y-4">
                        <div><label className="block text-sm font-medium">Title</label><input value={docTitle} onChange={e => setDocTitle(e.target.value)} className="w-full border rounded p-2" placeholder="Document Title" /></div>
                        <div>
                            <label className="block text-sm font-medium">Category</label>
                            <select value={docCategory} onChange={e => setDocCategory(e.target.value)} className="w-full border rounded p-2">
                                <option value="Contract">Contract</option>
                                <option value="ID Proof">ID Proof</option>
                                <option value="Education">Education</option>
                                <option value="Policy">Policy</option>
                                <option value="Payslip">Payslip</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        {docCategory === 'Education' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Education Level</label>
                                    <select
                                        value={eduLevel}
                                        onChange={e => { setEduLevel(e.target.value); setEduCourse(''); }}
                                        className="w-full border rounded p-2 mt-1"
                                        required
                                    >
                                        <option value="">Select Level</option>
                                        {EDUCATION_LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Course / Specialization</label>
                                    <select
                                        value={eduCourse}
                                        onChange={e => setEduCourse(e.target.value)}
                                        className="w-full border rounded p-2 mt-1"
                                        required={!!eduLevel}
                                        disabled={!eduLevel}
                                    >
                                        <option value="">Select Course</option>
                                        {eduLevel && EDUCATION_COURSES[eduLevel]?.map(course => (
                                            <option key={course} value={course}>{course}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}
                        {docCategory === 'Other' && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                                <label className="block text-sm font-medium text-primary-700">Enter Category Type</label>
                                <input
                                    value={customCategory}
                                    onChange={e => setCustomCategory(e.target.value)}
                                    className="w-full border border-primary-200 rounded p-2 focus:ring-primary-500 focus:border-primary-500"
                                    placeholder="e.g. Certifications, Awards"
                                    required
                                />
                            </div>
                        )}
                        <div><label className="block text-sm font-medium">File</label><input type="file" onChange={e => setDocFile(e.target.files?.[0] || null)} className="w-full border rounded p-2" required /></div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setIsDocUploadOpen(false)} className="px-4 py-2 border rounded">Cancel</button>
                            <button type="submit" disabled={!docFile} className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50">Upload</button>
                        </div>
                    </form>
                </ModalBase>
            )}

        </div>
    )
};

function ArrowLeftIcon(props: SVGProps<SVGSVGElement>) { return (<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>); }