// TemplateList.tsx
import React, { useState, useEffect } from 'react';
import { OnboardingTemplate } from '../../../types';
import * as supabaseService from '../../../services/supabaseService';
import { TemplateBuilder } from './TemplateBuilder';
import { Plus, Edit2, Trash2, Copy } from 'lucide-react';

export const TemplateList: React.FC = () => {
    const [templates, setTemplates] = useState<OnboardingTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

    useEffect(() => {
        loadTemplates();
    }, [isEditing]);

    const loadTemplates = async () => {
        setLoading(true);
        try {
            const data = await supabaseService.getOnboardingTemplates();
            setTemplates(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (confirm('Are you sure you want to delete this template?')) {
            try {
                await supabaseService.deleteOnboardingTemplate(id);
                loadTemplates();
            } catch (error) {
                alert('Failed to delete template');
            }
        }
    };

    if (isEditing) {
        return (
            <TemplateBuilder 
                templateId={selectedTemplateId} 
                onClose={() => { setIsEditing(false); setSelectedTemplateId(null); }} 
            />
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Onboarding Templates</h3>
                    <p className="text-sm text-gray-500">Manage standardized onboarding checklists for different roles/departments.</p>
                </div>
                <button 
                    onClick={() => setIsEditing(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700"
                >
                    <Plus className="w-4 h-4" /> Create Template
                </button>
            </div>

            {loading ? (
                <div className="text-center py-10">Loading...</div>
            ) : templates.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-lg border border-dashed">
                    <p className="text-gray-500">No templates found. Create one to get started.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {templates.map(template => (
                        <div key={template.id} className="bg-white border rounded-xl p-6 hover:shadow-md transition-shadow relative group">
                            <div className="flex justify-between items-start mb-4">
                                <h4 className="font-semibold text-lg text-gray-900">{template.name}</h4>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => { setSelectedTemplateId(template.id); setIsEditing(true); }}
                                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={(e) => handleDelete(template.id, e)}
                                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            <p className="text-sm text-gray-600 mb-4 h-10 line-clamp-2">{template.description || 'No description provided.'}</p>
                            
                            <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-4">
                                <span>{template.task_count} Tasks</span>
                                <div>
                                    {/* Placeholder for department badges if needed */}
                                    {template.applicable_departments?.slice(0, 2).map(d => (
                                        <span key={d} className="bg-gray-100 px-2 py-1 rounded mx-1">{d}</span>
                                    ))}
                                    {(template.applicable_departments?.length || 0) > 2 && <span>+{template.applicable_departments!.length - 2}</span>}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
