import React, { useState } from 'react';
import { Holiday } from '../../types';
import { Plus, X, Trash2 } from 'lucide-react';

interface HolidaysConfigProps {
    holidays: Holiday[];
    onSave: (holiday: Partial<Holiday>) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}

export const HolidaysConfig: React.FC<HolidaysConfigProps> = ({ holidays, onSave, onDelete }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        await onSave({
            name: formData.get('name') as string,
            date: formData.get('date') as string,
            description: formData.get('description') as string,
            is_recurring: formData.get('is_recurring') === 'on'
        });
        setIsModalOpen(false);
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-900">Holidays Configuration</h3>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <Plus className="w-4 h-4" /> Add Holiday
                </button>
            </div>

            <div className="space-y-3">
                {holidays.map(holiday => (
                    <div key={holiday.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-100">
                        <div className="flex items-center gap-4">
                            <div className="bg-white px-3 py-1.5 rounded border border-gray-200 text-sm font-semibold text-gray-700">
                                {new Date(holiday.date).toLocaleDateString()}
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-900">{holiday.name}</h4>
                                <p className="text-xs text-gray-500">{holiday.description || 'No description'}</p>
                            </div>
                        </div>
                        <button onClick={() => onDelete(holiday.id)} className="text-gray-400 hover:text-red-600">
                            <Trash2 className="w-5 h-5" />
                        </button>
                    </div>
                ))}
                {holidays.length === 0 && (
                    <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-lg">
                        No holidays configured.
                    </div>
                )}
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-gray-900">Add Holiday</h3>
                            <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-gray-200 rounded-full text-gray-500">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input name="name" required className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                                <input type="date" name="date" required className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <input name="description" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>
                            <div className="flex items-center gap-2">
                                <input type="checkbox" name="is_recurring" id="recur" className="rounded text-blue-600 focus:ring-blue-500" />
                                <label htmlFor="recur" className="text-sm text-gray-700">Recurring yearly?</label>
                            </div>
                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
