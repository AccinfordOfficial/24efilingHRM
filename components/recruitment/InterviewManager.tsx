import React, { useState, useEffect } from 'react';
import { Interview, Profile, Candidate } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { Calendar, Clock, Video, Phone, MapPin, User, Plus, X, Trash2, Edit2 } from 'lucide-react';

interface InterviewManagerProps {
    employees: Profile[];
}

export const InterviewManager: React.FC<InterviewManagerProps> = ({ employees }) => {
    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingInterview, setEditingInterview] = useState<Interview | null>(null);

    // Form State
    const [formData, setFormData] = useState<Partial<Interview>>({
        candidate_id: '',
        interviewer_id: '',
        scheduled_at: '',
        duration_minutes: 30,
        mode: 'Remote',
        status: 'Scheduled',
        notes: '',
        meeting_link: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [interviewsData, candidatesData] = await Promise.all([
                supabaseService.getInterviews(),
                supabaseService.getCandidates() // We need all candidates to select from
            ]);
            setInterviews(interviewsData);
            setCandidates(candidatesData);
        } catch (error) {
            console.error("Error fetching interview data:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await supabaseService.saveInterview({
                ...formData,
                id: editingInterview?.id // If editing, include ID
            });
            setIsModalOpen(false);
            setEditingInterview(null);
            resetForm();
            fetchData();
        } catch (error: any) {
            alert(`Failed to save interview: ${error.message}`);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this interview?")) return;
        try {
            await supabaseService.deleteInterview(id);
            fetchData();
        } catch (error: any) {
            alert(`Failed to delete: ${error.message}`);
        }
    };

    const handleEdit = (interview: Interview) => {
        setEditingInterview(interview);
        setFormData({
            candidate_id: interview.candidate_id,
            interviewer_id: interview.interviewer_id,
            scheduled_at: interview.scheduled_at.slice(0, 16), // Format for datetime-local
            duration_minutes: interview.duration_minutes,
            mode: interview.mode,
            status: interview.status,
            notes: interview.notes,
            meeting_link: interview.meeting_link
        });
        setIsModalOpen(true);
    };

    const resetForm = () => {
        setFormData({
            candidate_id: '',
            interviewer_id: '',
            scheduled_at: '',
            duration_minutes: 30,
            mode: 'Remote',
            status: 'Scheduled',
            notes: '',
            meeting_link: ''
        });
    };

    const getModeIcon = (mode: string) => {
        switch (mode) {
            case 'Remote': return <Video className="w-4 h-4" />;
            case 'Phone': return <Phone className="w-4 h-4" />;
            case 'In-person': return <MapPin className="w-4 h-4" />;
            default: return <Clock className="w-4 h-4" />;
        }
    };

    return (
        <div className="flex flex-col h-full bg-gray-50">
            {/* Header */}
            <div className="p-6 bg-white border-b border-gray-200 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Interview Management</h2>
                    <p className="text-sm text-gray-500">Schedule and track interviews</p>
                </div>
                <button
                    onClick={() => { resetForm(); setEditingInterview(null); setIsModalOpen(true); }}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
                >
                    <Plus className="w-4 h-4" />
                    Schedule Interview
                </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-auto p-6">
                {loading ? (
                    <div className="text-center py-10">Loading interviews...</div>
                ) : interviews.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
                        <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <h3 className="text-gray-900 font-medium">No interviews scheduled</h3>
                        <p className="text-gray-500 text-sm mt-1">Get started by scheduling a new interview.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {interviews.map(interview => (
                            <div key={interview.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <div className="font-semibold text-gray-900">{new Date(interview.scheduled_at).toLocaleDateString()}</div>
                                        <div className="text-sm text-primary-600 font-medium">{new Date(interview.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                    </div>
                                    <span className={`px-2 py-1 text-xs rounded-full font-medium 
                                        ${interview.status === 'Completed' ? 'bg-green-100 text-green-700' :
                                            interview.status === 'Cancelled' ? 'bg-red-100 text-red-700' :
                                                'bg-blue-100 text-blue-700'}`}>
                                        {interview.status}
                                    </span>
                                </div>

                                <div className="space-y-2 mb-4">
                                    <div className="flex items-center gap-2 text-sm text-gray-700">
                                        <User className="w-4 h-4 text-gray-400" />
                                        <span className="font-medium">{interview.candidate_name || 'Unknown Candidate'}</span>
                                        <span className="text-gray-400 text-xs">({interview.job_title})</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <span className="w-4 flex justify-center text-gray-400">@</span>
                                        <span>Interviewer: {interview.interviewer_name || 'Unassigned'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        {getModeIcon(interview.mode)}
                                        <span>{interview.mode} • {interview.duration_minutes} min</span>
                                    </div>
                                    {interview.meeting_link && (
                                        <div className="flex items-center gap-2 text-sm">
                                            <a href={interview.meeting_link} target="_blank" rel="noopener noreferrer" className="text-primary-600 underline">
                                                Join Meeting
                                            </a>
                                        </div>
                                    )}
                                </div>

                                <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                                    <button onClick={() => handleEdit(interview)} className="p-1.5 text-gray-500 hover:text-primary-600 rounded hover:bg-gray-50">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(interview.id)} className="p-1.5 text-gray-500 hover:text-red-600 rounded hover:bg-gray-50">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-gray-200">
                            <h3 className="font-semibold text-lg">{editingInterview ? 'Edit Interview' : 'Schedule Interview'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSave} className="p-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Candidate</label>
                                <select
                                    required
                                    value={formData.candidate_id}
                                    onChange={e => setFormData({ ...formData, candidate_id: e.target.value })}
                                    className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                >
                                    <option value="">Select Candidate</option>
                                    {candidates.map(c => (
                                        <option key={c.id} value={c.id}>{c.first_name} {c.last_name} ({c.job_title})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={formData.scheduled_at}
                                        onChange={e => setFormData({ ...formData, scheduled_at: e.target.value })}
                                        className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
                                    <input
                                        type="number"
                                        min="15"
                                        step="15"
                                        required
                                        value={formData.duration_minutes}
                                        onChange={e => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                                        className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Interviewer</label>
                                <select
                                    value={formData.interviewer_id || ''}
                                    onChange={e => setFormData({ ...formData, interviewer_id: e.target.value })}
                                    className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                >
                                    <option value="">Select Interviewer</option>
                                    {employees.map(emp => (
                                        <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} - {emp.job_title}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mode</label>
                                    <select
                                        value={formData.mode}
                                        onChange={e => setFormData({ ...formData, mode: e.target.value as any })}
                                        className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                    >
                                        <option value="Remote">Remote</option>
                                        <option value="In-person">In-person</option>
                                        <option value="Phone">Phone</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                    <select
                                        value={formData.status}
                                        onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                                        className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                    >
                                        <option value="Scheduled">Scheduled</option>
                                        <option value="Completed">Completed</option>
                                        <option value="Cancelled">Cancelled</option>
                                        <option value="No-show">No-show</option>
                                    </select>
                                </div>
                            </div>

                            {formData.mode !== 'In-person' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Link</label>
                                    <input
                                        type="url"
                                        placeholder="https://meet.google.com/..."
                                        value={formData.meeting_link || ''}
                                        onChange={e => setFormData({ ...formData, meeting_link: e.target.value })}
                                        className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                                <textarea
                                    value={formData.notes || ''}
                                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                    rows={2}
                                    className="w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm p-2 border"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none"
                                >
                                    {editingInterview ? 'Update' : 'Schedule'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
