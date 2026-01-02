
import React, { useState } from 'react';
import { Asset, AssetStatus } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { X } from 'lucide-react';

interface ReturnAssetModalProps {
    isOpen: boolean;
    onClose: () => void;
    asset: Asset;
    onSuccess: () => void;
}

export const ReturnAssetModal: React.FC<ReturnAssetModalProps> = ({ isOpen, onClose, asset, onSuccess }) => {
    const [submitting, setSubmitting] = useState(false);
    const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);
    const [conditionReturn, setConditionReturn] = useState('Good');
    const [finalStatus, setFinalStatus] = useState<AssetStatus>('in_stock');
    const [notes, setNotes] = useState('');

    const handleReturn = async () => {
        setSubmitting(true);
        try {
            await supabaseService.returnAsset(asset.id, returnDate, conditionReturn, notes, finalStatus);
            onSuccess();
            onClose();
        } catch (error: any) {
            alert("Failed to return asset: " + error.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-semibold">Return Asset: {asset.serial_no}</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Return Date *</label>
                        <input
                            type="date"
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            value={returnDate}
                            onChange={(e) => setReturnDate(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Condition on Return *</label>
                        <select
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            value={conditionReturn}
                            onChange={(e) => setConditionReturn(e.target.value)}
                        >
                            <option value="Good">Good</option>
                            <option value="Fair">Fair</option>
                            <option value="Damaged">Damaged</option>
                            <option value="Non-functional">Non-functional</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Resulting Asset Status *</label>
                        <select
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            value={finalStatus}
                            onChange={(e) => setFinalStatus(e.target.value as AssetStatus)}
                        >
                            <option value="in_stock">In Stock (Available)</option>
                            <option value="damaged">Damaged</option>
                            <option value="lost">Lost</option>
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Status the asset will have after return.</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                        <textarea
                            className="w-full border border-gray-300 rounded-md p-2 text-sm"
                            rows={3}
                            placeholder="Return notes..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>
                </div>

                <div className="p-4 border-t bg-gray-50 flex justify-end gap-3 rounded-b-lg">
                    <button onClick={onClose} className="px-4 py-2 border-gray-300 border rounded text-gray-700 hover:bg-gray-100">Cancel</button>
                    <button onClick={handleReturn} disabled={submitting} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">
                        {submitting ? 'Processing...' : 'Confirm Return'}
                    </button>
                </div>
            </div>
        </div>
    );
};
