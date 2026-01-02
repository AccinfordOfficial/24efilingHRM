import React, { useState, useEffect } from 'react';
import { Candidate, CandidateHistory, Offer, Interview, Profile } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { X, Calendar, Clock, FileText, Activity, User, Save } from 'lucide-react';

interface CandidateDetailModalProps {
    candidate: Candidate;
    onClose: () => void;
    onUpdate: () => void; // Refresh parent
    employees: Profile[];
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({ candidate, onClose, onUpdate, employees }) => {
    const [activeTab, setActiveTab] = useState<'details' | 'history' | 'interviews' | 'offers'>('details');
    const [history, setHistory] = useState<CandidateHistory[]>([]);
    const [offers, setOffers] = useState<Offer[]>([]);
    const [interviews, setInterviews] = useState<Interview[]>([]);

    const [formData, setFormData] = useState<Partial<Candidate>>({ ...candidate });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        // Fetch related data
        const fetchData = async () => {
            try {
                const [histData, offData, intData] = await Promise.all([
                    supabaseService.getCandidateHistory(candidate.id),
                    supabaseService.getCandidateOffers(candidate.id),
                    supabaseService.getInterviews() // Should filter by candidate ideally
                ]);
                setHistory(histData);
                setOffers(offData);
                // Client-side filter for interviews as getInterviews returns all (optimization needed later)
                setInterviews(intData.filter(i => i.candidate_id === candidate.id));
            } catch (error) {
                console.error("Error loading details:", error);
            }
        };
        fetchData();
    }, [candidate.id]);

    const handleSaveDetails = async () => {
        setSaving(true);
        try {
            await supabaseService.saveCandidate(formData);
            // Log history
            await supabaseService.logCandidateHistory({
                candidate_id: candidate.id,
                change_type: 'detail_update',
                comment: 'Updated candidate details',
                changed_by: await supabaseService.getCurrentUserId()
            });
            onUpdate();
            // Don't close, just notify success
        } catch (error) {
            console.error("Failed to save:", error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b border-gray-200 flex justify-between items-start bg-gray-50">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">{formData.first_name} {formData.last_name}</h2>
                        <p className="text-sm text-gray-500">{formData.email} • {candidate.job_openings?.title}</p>
                        <div className="mt-2 flex gap-2">
                            <span className="px-2 py-1 bg-primary-100 text-primary-700 text-xs rounded-full font-semibold">{formData.stage}</span>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full">
                        <X className="w-6 h-6 text-gray-500" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-gray-200 px-4">
                    <button onClick={() => setActiveTab('details')} className={`py-3 px-4 text-sm font-medium border-b-2 ${activeTab === 'details' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>Details</button>
                    <button onClick={() => setActiveTab('history')} className={`py-3 px-4 text-sm font-medium border-b-2 ${activeTab === 'history' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>History</button>
                    <button onClick={() => setActiveTab('interviews')} className={`py-3 px-4 text-sm font-medium border-b-2 ${activeTab === 'interviews' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>Interviews ({interviews.length})</button>
                    <button onClick={() => setActiveTab('offers')} className={`py-3 px-4 text-sm font-medium border-b-2 ${activeTab === 'offers' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>Offers ({offers.length})</button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
                    {activeTab === 'details' && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                                    <User className="w-5 h-5 text-gray-400" />
                                    Personal Information
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">First Name</label>
                                        <input type="text" value={formData.first_name} onChange={e => setFormData({ ...formData, first_name: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Last Name</label>
                                        <input type="text" value={formData.last_name} onChange={e => setFormData({ ...formData, last_name: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Email</label>
                                        <input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Phone</label>
                                        <input type="tel" value={formData.phone || ''} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                                <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-gray-400" />
                                    Application Details
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Recruiter</label>
                                        <select value={formData.assigned_to || ''} onChange={e => setFormData({ ...formData, assigned_to: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2">
                                            <option value="">Unassigned</option>
                                            {employees.map(emp => (
                                                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Source</label>
                                        <select value={formData.source || ''} onChange={e => setFormData({ ...formData, source: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2">
                                            <option value="LinkedIn">LinkedIn</option>
                                            <option value="Website">Website</option>
                                            <option value="Referral">Referral</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Expected Salary</label>
                                        <input type="number" value={formData.expected_salary || ''} onChange={e => setFormData({ ...formData, expected_salary: parseFloat(e.target.value) })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Available From</label>
                                        <input type="date" value={formData.available_from || ''} onChange={e => setFormData({ ...formData, available_from: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Cover Letter</label>
                                        <textarea rows={3} value={formData.cover_letter || ''} onChange={e => setFormData({ ...formData, cover_letter: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2"></textarea>
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Tags (comma separated)</label>
                                        <input type="text" placeholder="e.g. senior, urgent, local" value={formData.tags?.join(', ') || ''} onChange={e => setFormData({ ...formData, tags: e.target.value.split(',').map(s => s.trim()) })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-gray-700">Notes</label>
                                        <textarea rows={3} value={formData.notes || ''} onChange={e => setFormData({ ...formData, notes: e.target.value })} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2"></textarea>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button onClick={handleSaveDetails} disabled={saving} className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50">
                                    <Save className="w-4 h-4" />
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'history' && (
                        <div className="space-y-4">
                            {history.length === 0 ? <p className="text-gray-500 italic">No history logged yet.</p> : history.map(h => (
                                <div key={h.id} className="flex gap-4 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
                                    <div className="mt-1">
                                        <Activity className="w-5 h-5 text-gray-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {h.change_type === 'stage_change' ? `Moved from ${h.from_value} to ${h.to_value}` : h.change_type}
                                        </p>
                                        <p className="text-sm text-gray-500">{h.comment}</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {new Date(h.created_at).toLocaleString()} by {h.profiles?.first_name || 'System'}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'interviews' && (
                        <div className="space-y-4">
                            {interviews.length === 0 ? <p className="text-gray-500 italic">No interviews scheduled.</p> : interviews.map(i => (
                                <div key={i.id} className="p-4 bg-white rounded-lg border border-gray-200 shadow-sm flex justify-between">
                                    <div>
                                        <div className="font-semibold">{new Date(i.scheduled_at).toLocaleString()}</div>
                                        <div className="text-sm text-gray-600">{i.mode} ({i.duration_minutes} min)</div>
                                        <div className="text-sm text-gray-500">Interviewer: {i.interviewer_id ? 'Assigned' : 'Unassigned'}</div>
                                    </div>
                                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full h-fit">{i.status}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'offers' && (
                        <div className="space-y-6">
                            {/* Create Offer Form */}
                            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                                <h4 className="text-sm font-semibold mb-3">Draft New Offer</h4>
                                <div className="grid grid-cols-2 gap-3 mb-3">
                                    <input placeholder="Position Title" className="border p-2 rounded text-sm" id="offer-title" />
                                    <input type="number" placeholder="Salary" className="border p-2 rounded text-sm" id="offer-salary" />
                                    <input type="date" placeholder="Joining Date" className="border p-2 rounded text-sm" id="offer-date" />
                                    <select className="border p-2 rounded text-sm" id="offer-status">
                                        <option value="Draft">Draft</option>
                                        <option value="Sent">Sent</option>
                                    </select>
                                </div>
                                <button
                                    onClick={async () => {
                                        const title = (document.getElementById('offer-title') as HTMLInputElement).value;
                                        const salary = (document.getElementById('offer-salary') as HTMLInputElement).value;
                                        const date = (document.getElementById('offer-date') as HTMLInputElement).value;
                                        const status = (document.getElementById('offer-status') as HTMLSelectElement).value;

                                        if (!title || !salary || !date) return alert("Please fill all fields");

                                        try {
                                            await supabaseService.saveOffer({
                                                candidate_id: candidate.id,
                                                position_title: title,
                                                salary: parseFloat(salary),
                                                joining_date: date,
                                                status: status as any,
                                                created_by: await supabaseService.getCurrentUserId()
                                            });
                                            // Refresh
                                            const offData = await supabaseService.getCandidateOffers(candidate.id);
                                            setOffers(offData);
                                            (document.getElementById('offer-title') as HTMLInputElement).value = '';
                                            (document.getElementById('offer-salary') as HTMLInputElement).value = '';
                                        } catch (e: any) {
                                            console.error(e);
                                            alert("Failed: " + e.message);
                                        }
                                    }}
                                    className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                                >
                                    Create Offer
                                </button>
                            </div>

                            {offers.length === 0 ? <p className="text-gray-500 italic">No offers created.</p> : offers.map(o => (
                                <div key={o.id} className="p-4 bg-white rounded-lg border border-gray-200 shadow-sm relative">
                                    <div className="flex justify-between">
                                        <h4 className="font-bold">{o.position_title}</h4>
                                        <span className={`px-2 py-1 text-xs rounded-full ${o.status === 'Accepted' ? 'bg-green-100 text-green-800' : 'bg-gray-100'}`}>{o.status}</span>
                                    </div>
                                    <div className="text-lg text-green-600 font-semibold mt-1">${o.salary.toLocaleString()}</div>
                                    <div className="text-sm text-gray-500 mt-1">Joining: {new Date(o.joining_date).toLocaleDateString()}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
