
import React, { useState } from 'react';
import { Asset, AssetStatus } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { X } from 'lucide-react';

interface AddAssetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    initialData?: Asset; // For Edit mode
}

export const AddAssetModal: React.FC<AddAssetModalProps> = ({ isOpen, onClose, onSuccess, initialData }) => {
    const [submitting, setSubmitting] = useState(false);

    // Form State
    const [name, setName] = useState(initialData?.name || '');
    const [category, setCategory] = useState(initialData?.category || 'Laptop');
    const [serialNo, setSerialNo] = useState(initialData?.serial_no || '');
    const [purchaseDate, setPurchaseDate] = useState(initialData?.purchase_date || '');
    const [status, setStatus] = useState<AssetStatus>(initialData?.status || 'in_stock');
    const [description, setDescription] = useState(initialData?.description || '');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const payload = {
                name,
                category,
                serial_no: serialNo,
                purchase_date: purchaseDate || undefined,
                status,
                description
            };

            if (initialData?.id) {
                await supabaseService.updateAsset(initialData.id, payload);
            } else {
                await supabaseService.createAsset(payload);
            }
            onSuccess();
            onClose();
        } catch (error: any) {
            alert("Error saving asset: " + error.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-semibold">{initialData ? 'Edit Asset' : 'Add New Asset'}</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-4 grid grid-cols-1 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Asset Name *</label>
                        <input
                            type="text"
                            required
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g. MacBook Pro M3"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                            <select
                                className="w-full border border-gray-300 rounded-md p-2 text-sm"
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                            >
                                <option value="Laptop">Laptop</option>
                                <option value="Mobile">Mobile</option>
                                <option value="Monitor">Monitor</option>
                                <option value="Accessories">Accessories</option>
                                <option value="Vehicle">Vehicle</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Serial Number *</label>
                            <input
                                type="text"
                                required
                                className="w-full border border-gray-300 rounded-md p-2 text-sm"
                                value={serialNo}
                                onChange={e => setSerialNo(e.target.value)}
                                placeholder="Unique Tag"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Date</label>
                            <input
                                type="date"
                                className="w-full border border-gray-300 rounded-md p-2 text-sm"
                                value={purchaseDate}
                                onChange={e => setPurchaseDate(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                            <select
                                className="w-full border border-gray-300 rounded-md p-2 text-sm"
                                value={status}
                                onChange={e => setStatus(e.target.value as AssetStatus)}
                            >
                                <option value="in_stock">In Stock</option>
                                <option value="assigned">Assigned</option>
                                <option value="damaged">Damaged</option>
                                <option value="lost">Lost</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description / Remarks</label>
                        <textarea
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            rows={3}
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="flex justify-end gap-3 mt-4 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-100">Cancel</button>
                        <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700">
                            {submitting ? 'Saving...' : 'Save Asset'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
