import React, { useState, useEffect } from 'react';
import { Candidate, JobOpening, Profile } from '../../types';
import * as supabaseService from '../../services/supabaseService';
import { Plus, X, Upload, User, Tag } from 'lucide-react';
import { CandidateDetailModal } from './CandidateDetailModal';
import { supabase } from '../../services/supabaseService';

interface CandidateKanbanProps {
    job: JobOpening;
    onBack: () => void;
    employees: Profile[];
}

const STAGES: Candidate['stage'][] = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'];

export const CandidateKanban: React.FC<CandidateKanbanProps> = ({ job, onBack, employees }) => {
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

    // Form State
    const [newCandidate, setNewCandidate] = useState<Partial<Candidate>>({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        source: '',
        stage: 'Applied',
        notes: '',
        tags: [],
        assigned_to: '',
        expected_salary: undefined,
        available_from: ''
    });
    const [tagInput, setTagInput] = useState('');
    const [resumeFile, setResumeFile] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchCandidates();

        // Realtime Subscription
        const channel = supabase
            .channel('public:candidates')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'candidates', filter: `job_id=eq.${job.id}` }, (payload) => {
                // Simplified refresh logic
                fetchCandidates();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [job.id]);

    const fetchCandidates = async () => {
        try {
            const data = await supabaseService.getCandidates(); // Fetches all
            const filtered = data.filter((c: any) => c.job_id === job.id);
            setCandidates(filtered);
        } catch (error) {
            console.error('Error fetching candidates:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDragStart = (e: React.DragEvent, id: string) => {
        e.dataTransfer.setData('text/plain', id);
        setDraggingId(id);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const handleDrop = async (e: React.DragEvent, stage: Candidate['stage']) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain');
        if (!id) return;

        // Optimistic Update
        const originalCandidates = [...candidates];
        const updatedCandidate = candidates.find(c => c.id === id);
        if (!updatedCandidate) return;

        setCandidates(prev => prev.map(c => c.id === id ? { ...c, stage } : c));
        setDraggingId(null);

        try {
            await supabaseService.updateCandidateStage(id, stage);
            // Log history
            await supabaseService.logCandidateHistory({
                candidate_id: id,
                change_type: 'stage_change',
                from_value: updatedCandidate.stage,
                to_value: stage,
                changed_by: await supabaseService.getCurrentUserId()
            });
        } catch (error) {
            console.error('Failed to update stage:', error);
            setCandidates(originalCandidates); // Revert
            fetchCandidates();
        }
    };

    const handleSaveCandidate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            let resumeUrl = '';
            if (resumeFile) {
                resumeUrl = await supabaseService.uploadResume(resumeFile);
            }

            const candidateToSave = {
                ...newCandidate,
                job_id: job.id,
                resume_url: resumeUrl,
                tags: tagInput ? tagInput.split(',').map(s => s.trim()) : []
            };

            await supabaseService.saveCandidate(candidateToSave);

            setIsAddModalOpen(false);
            setNewCandidate({
                first_name: '',
                last_name: '',
                email: '',
                phone: '',
                source: '',
                stage: 'Applied',
                notes: '',
                tags: [],
                assigned_to: '',
                expected_salary: undefined,
                available_from: ''
            });
            setTagInput('');
            setResumeFile(null);
            fetchCandidates();
        } catch (error: any) {
            alert(`Failed to add candidate: ${error.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    const getRecruiterName = (id?: string) => {
        if (!id) return null;
        const emp = employees.find(e => e.id === id);
        return emp ? `${emp.first_name} ${emp.last_name}` : 'Unknown';
    };

    // Helper to filter candidates per stage
    const getCandidatesByStage = (stage: string) => candidates.filter(c => c.stage === stage);

    return (
        <div className="flex flex-col h-full relative">
            {/* Header */}
            <div className="bg-white p-4 border-b border-gray-200 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="text-gray-500 hover:text-gray-700">
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    </button>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">{job.title} Pipeline</h2>
                        <span className="text-sm text-gray-500">{job.department} • {candidates.length} Candidates</span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-3 py-1.5 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 flex items-center gap-1"
                    >
                        <Plus className="w-4 h-4" />
                        Add Candidate
                    </button>
                </div>
            </div>

            {/* Kanban Board */}
            <div className="flex-1 overflow-x-auto overflow-y-hidden p-4 bg-gray-100">
                <div className="flex h-full gap-4 min-w-[max-content]">
                    {STAGES.map(stage => {
                        const stageCandidates = getCandidatesByStage(stage);
                        return (
                            <div
                                key={stage}
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDrop(e, stage)}
                                className={`w-80 flex-shrink-0 flex flex-col rounded-lg bg-gray-50 border-2 ${draggingId ? 'border-dashed border-gray-300' : 'border-transparent'}`}
                            >
                                {/* Column Header */}
                                <div className={`p-3 border-b border-gray-200 font-semibold text-sm flex justify-between items-center rounded-t-lg
                                    ${stage === 'Hired' ? 'bg-green-50 text-green-700' :
                                        stage === 'Rejected' ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-700'}
                                `}>
                                    <span>{stage}</span>
                                    <span className="bg-white px-2 py-0.5 rounded-full text-xs shadow-sm text-gray-500">{stageCandidates.length}</span>
                                </div>

                                {/* Cards Container */}
                                <div className="p-3 flex-1 overflow-y-auto space-y-3">
                                    {stageCandidates.map(candidate => (
                                        <div
                                            key={candidate.id}
                                            draggable
                                            onDragStart={(e) => handleDragStart(e, candidate.id)}
                                            onClick={() => setSelectedCandidate(candidate)}
                                            className="bg-white p-3 rounded shadow-sm border border-gray-200 cursor-pointer hover:shadow-md transition-shadow group"
                                        >
                                            <div className="flex justify-between items-start">
                                                <h4 className="font-medium text-gray-900 text-sm">{candidate.first_name} {candidate.last_name}</h4>
                                                {candidate.rating && (
                                                    <span className="text-yellow-500 text-xs font-bold">★ {candidate.rating}</span>
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-500 mt-1 truncate">{candidate.email}</div>

                                            {/* Tags */}
                                            {candidate.tags && candidate.tags.length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-2">
                                                    {candidate.tags.slice(0, 3).map(tag => (
                                                        <span key={tag} className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-[10px] rounded-full">{tag}</span>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="mt-3 pt-2 border-t border-gray-100 flex justify-between items-center text-xs text-gray-400">
                                                <span>{new Date(candidate.created_at).toLocaleDateString()}</span>
                                                {candidate.assigned_to && (
                                                    <div className="flex items-center gap-1 text-gray-600">
                                                        <User className="w-3 h-3" />
                                                        <span className="max-w-[80px] truncate">{getRecruiterName(candidate.assigned_to)?.split(' ')[0]}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {stageCandidates.length === 0 && (
                                        <div className="text-center py-4 text-xs text-gray-400 italic">No candidates</div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Add Candidate Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 sticky top-0 bg-white">
                            <h3 className="font-semibold text-lg">Add New Candidate</h3>
                            <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSaveCandidate} className="p-4 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                                    <input required type="text" value={newCandidate.first_name} onChange={e => setNewCandidate({ ...newCandidate, first_name: e.target.value })} className="w-full border-gray-300 rounded-md shadow-sm p-2 border" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                                    <input required type="text" value={newCandidate.last_name} onChange={e => setNewCandidate({ ...newCandidate, last_name: e.target.value })} className="w-full border-gray-300 rounded-md shadow-sm p-2 border" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                                <input required type="email" value={newCandidate.email} onChange={e => setNewCandidate({ ...newCandidate, email: e.target.value })} className="w-full border-gray-300 rounded-md shadow-sm p-2 border" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                                    <input type="tel" value={newCandidate.phone || ''} onChange={e => setNewCandidate({ ...newCandidate, phone: e.target.value })} className="w-full border-gray-300 rounded-md shadow-sm p-2 border" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Available From</label>
                                    <input type="date" value={newCandidate.available_from || ''} onChange={e => setNewCandidate({ ...newCandidate, available_from: e.target.value })} className="w-full border-gray-300 rounded-md shadow-sm p-2 border" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
                                    <select value={newCandidate.source || ''} onChange={e => setNewCandidate({ ...newCandidate, source: e.target.value })} className="w-full border-gray-300 rounded-md shadow-sm p-2 border">
                                        <option value="">Select Source</option>
                                        <option value="LinkedIn">LinkedIn</option>
                                        <option value="Website">Website</option>
                                        <option value="Referral">Referral</option>
                                        <option value="Indeed">Indeed</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Recruiter</label>
                                    <select value={newCandidate.assigned_to || ''} onChange={e => setNewCandidate({ ...newCandidate, assigned_to: e.target.value })} className="w-full border-gray-300 rounded-md shadow-sm p-2 border">
                                        <option value="">Unassigned</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
                                <input type="text" placeholder="e.g. senior, urgent (comma separated)" value={tagInput} onChange={e => setTagInput(e.target.value)} className="w-full border-gray-300 rounded-md shadow-sm p-2 border" />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Resume</label>
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                                    <div className="space-y-1 text-center">
                                        <Upload className="mx-auto h-12 w-12 text-gray-400" />
                                        <div className="flex text-sm text-gray-600 justify-center">
                                            <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500">
                                                <span>Upload a file</span>
                                                <input id="file-upload" name="file-upload" type="file" accept=".pdf,.doc,.docx" className="sr-only" onChange={(e) => setResumeFile(e.target.files?.[0] || null)} />
                                            </label>
                                        </div>
                                        <p className="text-xs text-gray-500">PDF, DOC up to 10MB</p>
                                        {resumeFile && <p className="text-sm text-green-600 font-medium">{resumeFile.name}</p>}
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-4">
                                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">Cancel</button>
                                <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50">
                                    {submitting ? 'Saving...' : 'Add Candidate'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {selectedCandidate && (
                <CandidateDetailModal
                    candidate={selectedCandidate}
                    onClose={() => setSelectedCandidate(null)}
                    onUpdate={() => { fetchCandidates(); setSelectedCandidate(null); }} // Refresh and close, or keep open? Refresh only is better but tricky with local state.
                    employees={employees}
                />
            )}
        </div>
    );
};
