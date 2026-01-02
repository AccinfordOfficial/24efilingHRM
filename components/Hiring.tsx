import React, { useState, SVGProps } from 'react';
import type { Candidate } from '../types';

// Adapter type for the component's internal use, assuming we might map Candidate to this or just use Candidate directly.
// Since this component seems unused or legacy, we will adhere to the Candidate type from types.ts
// and derive missing fields for display.

interface HiringProps {
    candidates: Candidate[];
    onAddCandidate?: (payload: { name: string, position: string }) => Promise<void>; // Simplified payload
    onUpdateStage?: (candidateId: string, newStage: Candidate['stage']) => Promise<void>;
}

const AddCandidateModal: React.FC<{ onClose: () => void, onAdd: (payload: { name: string, position: string }) => Promise<void> }> = ({ onClose, onAdd }) => {
    const [name, setName] = useState('');
    const [position, setPosition] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !position) return;
        await onAdd({ name, position });
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-lg font-semibold">Add New Candidate</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200">
                        <XMarkIcon className="h-6 w-6 text-gray-600" />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700">Full Name</label>
                        <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500" placeholder="e.g., Jane Doe" />
                    </div>
                    <div>
                        <label htmlFor="position" className="block text-sm font-medium text-gray-700">Position Applied For</label>
                        <input id="position" type="text" value={position} onChange={(e) => setPosition(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500" placeholder="e.g., Senior Frontend Engineer" />
                    </div>
                    <div className="text-right pt-2">
                        <button type="button" onClick={onClose} className="mr-2 inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                        <button type="submit" className="inline-flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700">Add Candidate</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const stages: Candidate['stage'][] = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'];

const stageColors: Record<Candidate['stage'], string> = {
    'Applied': 'border-t-gray-400',
    'Screening': 'border-t-blue-500',
    'Interview': 'border-t-purple-500',
    'Offer': 'border-t-yellow-500',
    'Hired': 'border-t-green-500',
    'Rejected': 'border-t-red-500',
};

const CandidateCard: React.FC<{ candidate: Candidate, isDraggable: boolean }> = ({ candidate, isDraggable }) => (
    <div
        draggable={isDraggable}
        onDragStart={isDraggable ? (e: React.DragEvent) => {
            e.dataTransfer.setData("candidateId", candidate.id);
        } : undefined}
        className={`bg-white p-3 rounded-md shadow-sm border border-gray-200 mb-3 ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
        <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-bold">
                {candidate.first_name[0]}
            </div>
            <div>
                <p className="font-semibold text-sm text-gray-800">{candidate.first_name} {candidate.last_name}</p>
                <p className="text-xs text-gray-500">Job ID: {candidate.job_id}</p>
            </div>
        </div>
    </div>
);


export const Hiring: React.FC<HiringProps> = ({ candidates, onAddCandidate, onUpdateStage }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStage: Candidate['stage']) => {
        e.preventDefault();
        if (!onUpdateStage) return;
        const candidateId = e.dataTransfer.getData("candidateId");
        if (candidateId) {
            onUpdateStage(candidateId, newStage);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        if (onUpdateStage) {
            e.preventDefault(); // This is necessary to allow dropping
        }
    };

    const candidatesByStage = stages.map(stage => ({
        stage,
        candidates: candidates.filter(c => c.stage === stage)
    }));

    return (
        <>
            <div>
                <div className="flex flex-col sm:flex-row justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Hiring Pipeline</h1>
                        <p className="text-gray-500">{onUpdateStage ? 'Drag and drop candidates to update their stage.' : 'Viewing hiring pipeline.'}</p>
                    </div>
                    {onAddCandidate && (
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="w-full sm:w-auto mt-4 sm:mt-0 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700"
                        >
                            Add Candidate
                        </button>
                    )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                    {candidatesByStage.map(({ stage, candidates }) => (
                        <div
                            key={stage}
                            className={`bg-gray-50 rounded-lg border-t-4 ${stageColors[stage]}`}
                            onDrop={(e) => handleDrop(e, stage)}
                            onDragOver={handleDragOver}
                        >
                            <div className="p-4">
                                <h2 className="font-semibold text-gray-700">{stage} ({candidates.length})</h2>
                            </div>
                            <div className="p-4 pt-0 min-h-[200px]">
                                {candidates.map(candidate => (
                                    <CandidateCard key={candidate.id} candidate={candidate} isDraggable={!!onUpdateStage} />
                                ))}
                                {candidates.length === 0 && (
                                    <div className="text-center py-4 text-xs text-gray-400">{onUpdateStage ? 'Drop candidates here.' : 'No candidates in this stage.'}</div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            {isModalOpen && onAddCandidate && <AddCandidateModal onClose={() => setIsModalOpen(false)} onAdd={onAddCandidate} />}
        </>
    );
};

function XMarkIcon(props: SVGProps<SVGSVGElement>) { return (<svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" ><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>); }