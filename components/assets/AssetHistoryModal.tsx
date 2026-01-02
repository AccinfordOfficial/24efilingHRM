
import React, { useState, useEffect } from 'react';
import { Asset, AssetAssignment } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { X, User } from 'lucide-react';

interface AssetHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    asset: Asset;
}

export const AssetHistoryModal: React.FC<AssetHistoryModalProps> = ({ isOpen, onClose, asset }) => {
    const [history, setHistory] = useState<AssetAssignment[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen && asset) {
            fetchHistory();
        }
    }, [isOpen, asset]);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const data = await supabaseService.getAssetHistory(asset.id);
            setHistory(data);
        } catch (error) {
            console.error("Failed to fetch history:", error);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-semibold">Asset History: {asset.name} ({asset.serial_no})</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 max-h-[60vh] overflow-y-auto">
                    {loading ? (
                        <div className="text-center py-4">Loading history...</div>
                    ) : history.length === 0 ? (
                        <div className="text-center py-4 text-gray-500">No history records found.</div>
                    ) : (
                        <div className="flow-root">
                            <ul role="list" className="-mb-8">
                                {history.map((record, recordIdx) => (
                                    <li key={record.id}>
                                        <div className="relative pb-8">
                                            {recordIdx !== history.length - 1 ? (
                                                <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true" />
                                            ) : null}
                                            <div className="relative flex space-x-3">
                                                <div>
                                                    <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${!record.return_date ? 'bg-green-500' : 'bg-gray-400'
                                                        }`}>
                                                        <User className="h-5 w-5 text-white" aria-hidden="true" />
                                                    </span>
                                                </div>
                                                <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                                                    <div>
                                                        <p className="text-sm text-gray-500">
                                                            Assigned to <span className="font-medium text-gray-900">{record.employee_name}</span>
                                                        </p>
                                                        {record.return_date && (
                                                            <p className="text-sm text-gray-500 mt-1">
                                                                Returned on {new Date(record.return_date).toLocaleDateString()}
                                                            </p>
                                                        )}
                                                        {record.notes && (
                                                            <p className="text-xs text-gray-400 mt-1 italic">
                                                                "{record.notes}"
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                                        <time dateTime={record.assign_date}>{new Date(record.assign_date).toLocaleDateString()}</time>
                                                        <div className="text-xs mt-1">
                                                            {/* Condition */}
                                                            Assign: {record.condition_assign || 'N/A'}
                                                            {record.condition_return && ` | Return: ${record.condition_return}`}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
