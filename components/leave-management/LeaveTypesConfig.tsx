import React, { useState } from 'react';
import { LeaveType } from '../../types';
import { Plus, Edit2, Trash2, X } from 'lucide-react';

interface LeaveTypesConfigProps {
    leaveTypes: LeaveType[];
    onSave: (leaveType: Partial<LeaveType>) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}

export const LeaveTypesConfig: React.FC<LeaveTypesConfigProps> = ({ leaveTypes, onSave, onDelete }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingType, setEditingType] = useState<Partial<LeaveType> | null>(null);

    const handleEdit = (type: LeaveType) => {
        setEditingType(type);
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEditingType({});
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this leave type?')) {
            await onDelete(id);
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const newType: Partial<LeaveType> = {
            id: editingType?.id,
            name: formData.get('name') as string,
            code: formData.get('code') as string,
            days_allowed: parseInt(formData.get('days_allowed') as string),
            description: formData.get('description') as string,
            color: formData.get('color') as string,
            is_active: true // default to active
        };
        await onSave(newType);
        setIsModalOpen(false);
        setEditingType(null);
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-900">Leave Types Configuration</h3>
                <button
                    onClick={handleAdd}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <Plus className="w-4 h-4" /> Add Type
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-600 font-medium">
                        <tr>
                            <th className="px-4 py-3 rounded-l-lg">Name</th>
                            <th className="px-4 py-3">Code</th>
                            <th className="px-4 py-3">Quota (Days)</th>
                            <th className="px-4 py-3">Color</th>
                            <th className="px-4 py-3 rounded-r-lg text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {leaveTypes.map(type => (
                            <tr key={type.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-3 font-medium text-gray-900">{type.name}</td>
                                <td className="px-4 py-3 text-gray-500">{type.code}</td>
                                <td className="px-4 py-3 text-gray-500">{type.days_allowed}</td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <span className="w-4 h-4 rounded-full" style={{ backgroundColor: type.color || '#ccc' }}></span>
                                        <span className="text-gray-500">{type.color}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button onClick={() => handleEdit(type)} className="p-1 hover:bg-gray-200 rounded text-gray-600">
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button onClick={() => handleDelete(type.id)} className="p-1 hover:bg-red-50 rounded text-red-600">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {leaveTypes.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                                    No leave types configured.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-gray-900">{editingType?.id ? 'Edit Leave Type' : 'Add Leave Type'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-gray-200 rounded-full text-gray-500">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input name="name" defaultValue={editingType?.name} required className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Casual Leave" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                                    <input name="code" defaultValue={editingType?.code} required className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. CL" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Yearly Quota</label>
                                    <input type="number" name="days_allowed" defaultValue={editingType?.days_allowed || 0} required min="0" className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                                <input type="color" name="color" defaultValue={editingType?.color || '#3B82F6'} className="w-full h-10 p-1 border rounded-lg cursor-pointer" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea name="description" defaultValue={editingType?.description} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" rows={3}></textarea>
                            </div>
                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Type</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
