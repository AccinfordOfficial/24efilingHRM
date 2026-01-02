
import React, { useEffect, useState } from 'react';
import { Asset } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { AssetHistoryModal } from '../assets/AssetHistoryModal';
import { History } from 'lucide-react';

export const MyAssets: React.FC<{ userId: string }> = ({ userId }) => {
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);
    const [historyAsset, setHistoryAsset] = useState<Asset | null>(null);

    useEffect(() => {
        const fetchAssets = async () => {
            try {
                const data = await supabaseService.getEmployeeAssets(userId);
                setAssets(data);
            } catch (error) {
                console.error("Failed to fetch assets:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchAssets();
    }, [userId]);

    if (loading) return <div>Loading assets...</div>;

    return (
        <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                <h3 className="text-lg leading-6 font-medium text-gray-900">My Assigned Assets</h3>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned Date</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">History</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {assets.map(asset => (
                            <tr key={asset.id}>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-medium text-gray-900">{asset.name}</div>
                                    <div className="text-xs text-gray-500">{asset.serial_no}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{asset.category}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {asset.active_assignment?.assign_date || '-'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <button
                                        onClick={() => setHistoryAsset(asset)}
                                        className="text-gray-600 hover:text-gray-900"
                                    >
                                        <History className="h-5 w-5" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {assets.length === 0 && (
                            <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500">No assets assigned to you.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {historyAsset && (
                <AssetHistoryModal
                    isOpen={!!historyAsset}
                    onClose={() => setHistoryAsset(null)}
                    asset={historyAsset}
                />
            )}
        </div>
    );
};
