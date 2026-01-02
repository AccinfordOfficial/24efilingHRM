
import React, { useState } from 'react';
import { Asset, AssetStatus } from '../types';
import * as supabaseService from '../services/supabaseService';
import { Plus, Search, Edit, Trash2, UserPlus, RotateCcw, History } from 'lucide-react';
import { AddAssetModal } from './assets/AddAssetModal';
import { AssignAssetModal } from './assets/AssignAssetModal';
import { ReturnAssetModal } from './assets/ReturnAssetModal';
import { AssetHistoryModal } from './assets/AssetHistoryModal';

interface AssetsProps {
    assets?: Asset[];
    onRefresh?: () => void;
}

export const Assets: React.FC<AssetsProps> = ({ assets: initialAssets = [], onRefresh }) => {
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Modals
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editAsset, setEditAsset] = useState<Asset | undefined>(undefined);

    const [assignAsset, setAssignAsset] = useState<Asset | null>(null);
    const [returnAsset, setReturnAsset] = useState<Asset | null>(null);
    const [historyAsset, setHistoryAsset] = useState<Asset | null>(null);

    const filteredAssets = initialAssets.filter(asset => {
        const matchesStatus = filterStatus === 'all' || asset.status === filterStatus;
        const matchesSearch = asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            asset.serial_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
            asset.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
            asset.assignee_name?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesStatus && matchesSearch;
    });

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this asset?")) {
            try {
                await supabaseService.deleteAsset(id);
                if (onRefresh) onRefresh();
            } catch (error: any) {
                alert("Error deleting asset: " + error.message);
            }
        }
    };

    const getStatusBadge = (status: AssetStatus) => {
        const styles: Record<string, string> = {
            'in_stock': 'bg-green-100 text-green-800',
            'assigned': 'bg-blue-100 text-blue-800',
            'damaged': 'bg-red-100 text-red-800',
            'lost': 'bg-gray-100 text-gray-800'
        };
        const labels: Record<string, string> = {
            'in_stock': 'In Stock',
            'assigned': 'Assigned',
            'damaged': 'Damaged',
            'lost': 'Lost'
        };
        return (
            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
                {labels[status] || status}
            </span>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header / Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-lg shadow-sm">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search assets..."
                            className="pl-9 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:ring-primary-500 focus:border-primary-500 w-64"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <select
                        className="border border-gray-300 rounded-md py-2 pl-3 pr-8 text-sm focus:ring-primary-500 focus:border-primary-500"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                    >
                        <option value="all">All Status</option>
                        <option value="in_stock">In Stock</option>
                        <option value="assigned">Assigned</option>
                        <option value="damaged">Damaged</option>
                        <option value="lost">Lost</option>
                    </select>
                </div>

                <button
                    onClick={() => { setEditAsset(undefined); setIsAddOpen(true); }}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Asset
                </button>
            </div>

            {/* Table */}
            <div className="bg-white shadow-sm rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asset Details</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredAssets.map((asset) => (
                                <tr key={asset.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium text-gray-900">{asset.name}</span>
                                            <span className="text-xs text-gray-500">S/N: {asset.serial_no}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {asset.category}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {getStatusBadge(asset.status)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {asset.assignee_name ? (
                                            <div className="flex flex-col">
                                                <span className="font-medium text-gray-900">{asset.assignee_name}</span>
                                                {asset.active_assignment?.assign_date && (
                                                    <span className="text-xs text-gray-400">Since {new Date(asset.active_assignment.assign_date).toLocaleDateString()}</span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-gray-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <div className="flex justify-end gap-2">
                                            {asset.status === 'in_stock' && (
                                                <button
                                                    onClick={() => setAssignAsset(asset)}
                                                    title="Assign Asset"
                                                    className="text-primary-600 hover:text-primary-900 p-1"
                                                >
                                                    <UserPlus className="h-4 w-4" />
                                                </button>
                                            )}
                                            {asset.status === 'assigned' && (
                                                <button
                                                    onClick={() => setReturnAsset(asset)}
                                                    title="Return Asset"
                                                    className="text-orange-600 hover:text-orange-900 p-1"
                                                >
                                                    <RotateCcw className="h-4 w-4" />
                                                </button>
                                            )}
                                            <button
                                                onClick={() => setHistoryAsset(asset)}
                                                title="History"
                                                className="text-gray-600 hover:text-gray-900 p-1"
                                            >
                                                <History className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => { setEditAsset(asset); setIsAddOpen(true); }}
                                                title="Edit"
                                                className="text-blue-600 hover:text-blue-900 p-1"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(asset.id)}
                                                title="Delete"
                                                className="text-red-600 hover:text-red-900 p-1"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredAssets.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                        No assets found matching your criteria.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <AddAssetModal
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onSuccess={() => { if (onRefresh) onRefresh(); }}
                initialData={editAsset}
            />

            {assignAsset && (
                <AssignAssetModal
                    isOpen={!!assignAsset}
                    onClose={() => setAssignAsset(null)}
                    assetId={assignAsset.id}
                    onSuccess={() => { setAssignAsset(null); if (onRefresh) onRefresh(); }}
                />
            )}

            {returnAsset && (
                <ReturnAssetModal
                    isOpen={!!returnAsset}
                    onClose={() => setReturnAsset(null)}
                    asset={returnAsset}
                    onSuccess={() => { setReturnAsset(null); if (onRefresh) onRefresh(); }}
                />
            )}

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