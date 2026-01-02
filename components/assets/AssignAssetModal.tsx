
import React, { useState, useEffect } from 'react';
import { Asset, Profile } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { X } from 'lucide-react';

interface AssignAssetModalProps {
    isOpen: boolean;
    onClose: () => void;
    employeeId?: string; // Optional: if provided, pre-selects employee
    assetId?: string; // Optional: if provided, pre-selects asset (e.g. from Asset List)
    onSuccess: () => void;
}

export const AssignAssetModal: React.FC<AssignAssetModalProps> = ({ isOpen, onClose, employeeId, assetId, onSuccess }) => {
    const [availableAssets, setAvailableAssets] = useState<Asset[]>([]);
    const [employees, setEmployees] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [selectedAssetId, setSelectedAssetId] = useState(assetId || '');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState(employeeId || '');
    const [assignDate, setAssignDate] = useState(new Date().toISOString().split('T')[0]);
    const [condition, setCondition] = useState('New');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (isOpen) {
            fetchData();
        }
    }, [isOpen]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [assetsData, employeesData] = await Promise.all([
                supabaseService.getAllAssets(),
                supabaseService.getAllProfiles()
            ]);

            // Filter assets: only in_stock
            const available = assetsData.filter(a => a.status === 'in_stock');
            setAvailableAssets(available);
            setEmployees(employeesData.filter(e => e.status === 'ACTIVE'));

        } catch (error) {
            console.error("Failed to fetch data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAssign = async () => {
        if (!selectedAssetId) return alert("Please select an asset.");
        if (!selectedEmployeeId) return alert("Please select an employee.");

        setSubmitting(true);
        try {
            await supabaseService.assignAsset(selectedAssetId, selectedEmployeeId, assignDate, condition, notes);
            onSuccess();
            onClose();
        } catch (error: any) {
            alert("Failed to assign asset: " + error.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-semibold">Assign Asset</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 space-y-4">
                    {/* Employee Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Select Employee *</label>
                        <select
                            className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500"
                            value={selectedEmployeeId}
                            onChange={(e) => setSelectedEmployeeId(e.target.value)}
                            disabled={!!employeeId} // Disable if passed as prop
                        >
                            <option value="">Select Employee...</option>
                            {employees.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                    {emp.first_name} {emp.last_name} ({emp.employee_code || 'No Code'})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Asset Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Select Asset *</label>
                        {loading ? (
                            <div className="text-sm text-gray-500">Loading assets...</div>
                        ) : (
                            <select
                                className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-primary-500 focus:border-primary-500"
                                value={selectedAssetId}
                                onChange={(e) => setSelectedAssetId(e.target.value)}
                                disabled={!!assetId} // Disable if passed as prop
                            >
                                <option value="">Select available asset...</option>
                                {availableAssets.map(asset => (
                                    <option key={asset.id} value={asset.id}>
                                        {asset.name} ({asset.category}) - {asset.serial_no}
                                    </option>
                                ))}
                                {/* If current selected asset is not in available (e.g. passed prop but status changed or just fetching issue), show it? 
                                    Ideally if assetId passed, it SHOULD be available if we reached here. 
                                    Or we fetch specific asset if not in list. 
                                    For now assuming assetId passed is valid.
                                */}
                            </select>
                        )}
                        {availableAssets.length === 0 && !loading && (
                            <p className="text-xs text-red-500 mt-1">No available assets found.</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Assign Date *</label>
                        <input
                            type="date"
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            value={assignDate}
                            onChange={(e) => setAssignDate(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Condition *</label>
                        <select
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            value={condition}
                            onChange={(e) => setCondition(e.target.value)}
                        >
                            <option value="New">New</option>
                            <option value="Good">Good</option>
                            <option value="Fair">Fair</option>
                            <option value="Damaged">Damaged</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                        <textarea
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            rows={3}
                            placeholder="Optional assignment notes..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>
                </div>

                <div className="p-4 border-t bg-gray-50 flex justify-end gap-3 rounded-b-lg">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100 text-sm font-medium"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleAssign}
                        disabled={submitting || !selectedAssetId || !selectedEmployeeId}
                        className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 text-sm font-medium disabled:opacity-50"
                    >
                        {submitting ? 'Assigning...' : 'Assign'}
                    </button>
                </div>
            </div>
        </div>
    );
};
